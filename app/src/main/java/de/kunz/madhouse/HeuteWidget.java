package de.kunz.madhouse;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Startbildschirm-Widget „Heute“: dieselbe Liste wie im Hub (fällig bis heute, Termine nur heute, ohne Datum),
 * aus Haushalt ohne Müll, Wäsche und „zu klären“. Abhaken schließt die Aufgabe in Todoist, erneutes Tippen öffnet sie wieder.
 * Daten: von der Web-App (MadhouseAndroid.widgetSync) oder eigener Abruf alle 30 Minuten und per Aktualisieren-Knopf.
 * Gespeichert in SharedPreferences "heute" (nur in der App, nie geteilt).
 */
public class HeuteWidget extends AppWidgetProvider {
    static final String TICK = "de.kunz.madhouse.HEUTE_TICK";
    static final String REFRESH = "de.kunz.madhouse.HEUTE_REFRESH";
    static final String API = "https://api.todoist.com/api/v1";
    private static final Object LOCK = new Object();

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("heute", Context.MODE_PRIVATE); }
    static String today() { return LocalDate.now().toString(); }

    // ---------- Daten ----------
    static JSONArray arr(SharedPreferences p, String k) {
        try { return new JSONArray(p.getString(k, "[]")); } catch (Exception e) { return new JSONArray(); }
    }
    static JSONArray without(JSONArray a, Set<String> ids) {
        JSONArray o = new JSONArray();
        for (int i = 0; i < a.length(); i++) { JSONObject x = a.optJSONObject(i); if (x != null && !ids.contains(x.optString("id"))) o.put(x); }
        return o;
    }
    static Set<String> ids(JSONArray a) {
        Set<String> s = new HashSet<>();
        for (int i = 0; i < a.length(); i++) { JSONObject x = a.optJSONObject(i); if (x != null) s.add(x.optString("id")); }
        return s;
    }
    /** Erledigte von gestern fallen weg. */
    static JSONArray doneToday(SharedPreferences p) {
        if (!today().equals(p.getString("day", ""))) return new JSONArray();
        return arr(p, "done");
    }

    /** Aus der Web-App: Zugang, Projekt und die Heute-Liste übernehmen. */
    static void fromWeb(Context c, String json) {
        synchronized (LOCK) {
            try {
                JSONObject j = new JSONObject(json);
                SharedPreferences p = prefs(c);
                long sync = j.optLong("sync", 0);
                JSONArray mine = doneToday(p), webDone = j.optJSONArray("done"), open = j.optJSONArray("open");
                if (open == null) open = new JSONArray();
                // Im Widget nach dem letzten Abruf der App abgehakt: bleibt erledigt
                Set<String> neuer = new HashSet<>();
                JSONArray keep = new JSONArray();
                for (int i = 0; i < mine.length(); i++) {
                    JSONObject x = mine.getJSONObject(i);
                    if (x.optLong("at", 0) > sync) { neuer.add(x.optString("id")); keep.put(x); }
                }
                open = without(open, neuer);
                Set<String> have = ids(keep);
                if (webDone != null) for (int i = 0; i < webDone.length(); i++) { JSONObject x = webDone.getJSONObject(i); if (!have.contains(x.optString("id"))) { keep.put(x); have.add(x.optString("id")); } }
                // Was die App noch als erledigt kennt, aber wieder offen ist, gilt als offen
                keep = without(keep, ids(open));
                p.edit().putString("token", j.optString("token", p.getString("token", "")))
                        .putString("proj", j.optString("proj", "")).putString("secM", j.optString("secM", "")).putString("secW", j.optString("secW", ""))
                        .putString("open", open.toString()).putString("done", keep.toString()).putString("day", today())
                        .putString("err", "").putLong("ts", System.currentTimeMillis()).apply();
            } catch (Exception ignored) { }
        }
        update(c);
    }

    // ---------- Todoist ----------
    static String http(String token, String method, String path) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(API + path).openConnection();
        h.setRequestMethod(method);
        h.setConnectTimeout(8000);
        h.setReadTimeout(8000);
        h.setRequestProperty("Authorization", "Bearer " + token);
        if (!"GET".equals(method)) { h.setDoOutput(true); try (OutputStream o = h.getOutputStream()) { o.write(new byte[0]); } }
        int code = h.getResponseCode();
        if (code == 401 || code == 403) throw new SecurityException("auth");
        if (code >= 400) throw new Exception("http " + code);
        try (InputStream in = h.getInputStream()) {
            ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] buf = new byte[8192]; int n;
            while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
            return b.toString("UTF-8");
        }
    }

    /** Wartende Änderungen senden, dann die Liste neu holen. Läuft im Hintergrund. */
    static void refresh(Context c) {
        synchronized (LOCK) {
            SharedPreferences p = prefs(c);
            String token = p.getString("token", ""), proj = p.getString("proj", "");
            if (token.isEmpty() || proj.isEmpty()) return;
            try {
                JSONArray pend = arr(p, "pend"), left = new JSONArray();
                for (int i = 0; i < pend.length(); i++) {
                    JSONObject o = pend.getJSONObject(i);
                    try { http(token, "POST", "/tasks/" + o.getString("id") + ("close".equals(o.optString("op")) ? "/close" : "/reopen")); }
                    catch (SecurityException e) { throw e; }
                    catch (Exception e) { String m = String.valueOf(e.getMessage()); if (!m.startsWith("http 4")) left.put(o); }
                }
                p.edit().putString("pend", left.toString()).apply();
                Set<String> waiting = new HashSet<>();
                for (int i = 0; i < left.length(); i++) if ("close".equals(left.getJSONObject(i).optString("op"))) waiting.add(left.getJSONObject(i).optString("id"));

                List<JSONObject> all = new ArrayList<>();
                String cursor = null;
                do {
                    String q = "/tasks?project_id=" + URLEncoder.encode(proj, "UTF-8") + "&limit=200" + (cursor != null ? "&cursor=" + URLEncoder.encode(cursor, "UTF-8") : "");
                    JSONObject r = new JSONObject(http(token, "GET", q));
                    JSONArray res = r.optJSONArray("results");
                    if (res != null) for (int i = 0; i < res.length(); i++) all.add(res.getJSONObject(i));
                    cursor = r.isNull("next_cursor") ? null : r.optString("next_cursor", null);
                } while (cursor != null && !cursor.isEmpty());

                JSONArray open = new JSONArray();
                String t0 = today(), secM = p.getString("secM", ""), secW = p.getString("secW", "");
                List<JSONObject> rows = new ArrayList<>();
                for (JSONObject t : all) {
                    String id = String.valueOf(t.opt("id"));
                    if (waiting.contains(id)) continue;
                    String sec = t.isNull("section_id") ? "" : String.valueOf(t.opt("section_id"));
                    if ((!secM.isEmpty() && secM.equals(sec)) || (!secW.isEmpty() && secW.equals(sec))) continue;
                    Set<String> labels = new HashSet<>();
                    JSONArray la = t.optJSONArray("labels");
                    if (la != null) for (int i = 0; i < la.length(); i++) labels.add(la.optString(i));
                    if (labels.contains("zu-klaeren")) continue;
                    String person = "";
                    for (String k : new String[]{"papa", "mama", "luis", "malea"}) if (labels.contains(k)) { person = k; break; }
                    JSONObject due = t.optJSONObject("due");
                    JSONObject x = new JSONObject().put("id", id).put("c", t.optString("content")).put("p", person);
                    if (due == null) {
                        if (labels.contains("termin")) continue;
                        x.put("date", "").put("time", "").put("ts", 0);
                    } else {
                        String d = due.optString("datetime", "");
                        if (d.isEmpty() || "null".equals(d)) d = due.optString("date", "");
                        String date, time = ""; long ts;
                        if (d.length() <= 10) { date = d; ts = LocalDate.parse(d).atTime(23, 59).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(); }
                        else {
                            LocalDateTime lt = d.endsWith("Z") ? LocalDateTime.ofInstant(Instant.parse(d), ZoneId.systemDefault()) : LocalDateTime.parse(d.length() > 19 ? d.substring(0, 19) : d);
                            date = lt.toLocalDate().toString(); time = String.format(Locale.GERMANY, "%02d:%02d", lt.getHour(), lt.getMinute());
                            ts = lt.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
                        }
                        if (date.compareTo(t0) > 0) continue;
                        if (labels.contains("termin") && !date.equals(t0)) continue;
                        x.put("date", date).put("time", time).put("ts", ts);
                    }
                    rows.add(x);
                }
                for (JSONObject x : rows) open.put(x);
                JSONArray done = without(doneToday(p), ids(open));
                p.edit().putString("open", open.toString()).putString("done", done.toString()).putString("day", t0)
                        .putString("err", "").putLong("ts", System.currentTimeMillis()).apply();
            } catch (SecurityException e) {
                p.edit().putString("err", "auth").apply();
            } catch (Exception e) {
                p.edit().putString("err", "net").apply();
            }
        }
        update(c);
    }

    /** Abhaken oder wieder öffnen: sofort im Widget, dann an Todoist. */
    static void tick(Context c, String id, boolean wasDone) {
        synchronized (LOCK) {
            try {
                SharedPreferences p = prefs(c);
                JSONArray open = arr(p, "open"), done = doneToday(p), pend = arr(p, "pend");
                Set<String> one = new HashSet<>(); one.add(id);
                JSONArray from = wasDone ? done : open;
                JSONObject item = null;
                for (int i = 0; i < from.length(); i++) if (id.equals(from.getJSONObject(i).optString("id"))) item = from.getJSONObject(i);
                if (item == null) return;
                // Gegenläufige wartende Änderung hebt sich auf
                String op = wasDone ? "reopen" : "close", back = wasDone ? "close" : "reopen";
                JSONArray np = new JSONArray(); boolean cancelled = false;
                for (int i = 0; i < pend.length(); i++) { JSONObject o = pend.getJSONObject(i); if (id.equals(o.optString("id")) && back.equals(o.optString("op"))) cancelled = true; else np.put(o); }
                if (!cancelled) np.put(new JSONObject().put("id", id).put("op", op));
                if (wasDone) { done = without(done, one); item.remove("at"); open.put(item); }
                else { open = without(open, one); item.put("at", System.currentTimeMillis()); done.put(item); }
                p.edit().putString("open", open.toString()).putString("done", done.toString()).putString("day", today()).putString("pend", np.toString()).apply();
            } catch (Exception ignored) { }
        }
        update(c);
    }

    // ---------- Darstellung ----------
    static void update(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, HeuteWidget.class));
        if (ids == null || ids.length == 0) return;
        for (int id : ids) m.updateAppWidget(id, views(c, id));
        m.notifyAppWidgetViewDataChanged(ids, R.id.w_list);
    }

    static RemoteViews views(Context c, int wid) {
        SharedPreferences p = prefs(c);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_heute);
        int open = arr(p, "open").length(), done = doneToday(p).length(), all = open + done;
        boolean noToken = p.getString("token", "").isEmpty();
        String err = p.getString("err", "");
        LocalDate d = LocalDate.now();
        String day = d.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.GERMANY) + ", " + d.getDayOfMonth() + ". " + d.getMonth().getDisplayName(TextStyle.FULL, Locale.GERMANY);
        String sub = noToken ? "Madhouse einmal öffnen"
                : "auth".equals(err) ? "Zugang prüfen – Madhouse öffnen"
                : day + " · " + (open == 0 ? (done > 0 ? "alles erledigt" : "nichts fällig") : open + " offen");
        v.setTextViewText(R.id.w_sub, sub);
        v.setProgressBar(R.id.w_prog, Math.max(all, 1), done, false);
        v.setViewVisibility(R.id.w_prog, all > 0 ? View.VISIBLE : View.INVISIBLE);
        v.setTextViewText(R.id.w_empty_t, noToken ? "Einmal Madhouse öffnen,\ndann erscheinen hier die Aufgaben" : "Nichts fällig für heute");
        v.setViewVisibility(R.id.w_empty_ic, noToken ? View.GONE : View.VISIBLE);

        Intent app = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        v.setOnClickPendingIntent(R.id.w_head, PendingIntent.getActivity(c, 1, app, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        v.setOnClickPendingIntent(R.id.w_empty, PendingIntent.getActivity(c, 1, app, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        Intent neu = new Intent(c, MainActivity.class).putExtra("start", "neu").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        v.setOnClickPendingIntent(R.id.w_add, PendingIntent.getActivity(c, 2, neu, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        Intent rf = new Intent(c, Aktion.class).setAction(REFRESH);
        v.setOnClickPendingIntent(R.id.w_refresh, PendingIntent.getBroadcast(c, 3, rf, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));

        Intent svc = new Intent(c, HeuteService.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, wid);
        svc.setData(Uri.parse(svc.toUri(Intent.URI_INTENT_SCHEME)));
        v.setRemoteAdapter(R.id.w_list, svc);
        v.setEmptyView(R.id.w_list, R.id.w_empty);
        Intent tk = new Intent(c, Aktion.class).setAction(TICK);
        v.setPendingIntentTemplate(R.id.w_list, PendingIntent.getBroadcast(c, 4, tk, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE));
        return v;
    }

    // ---------- Empfang ----------
    private static void background(BroadcastResultHolder h, Context c, Runnable r) {
        new Thread(() -> { try { r.run(); } finally { h.finish(); } }).start();
    }
    private interface BroadcastResultHolder { void finish(); }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, views(c, id));
        final PendingResult pr = goAsync();
        final Context app = c.getApplicationContext();
        background(pr::finish, app, () -> refresh(app));
    }

    /** Abhaken und Aktualisieren: nur über die eigenen PendingIntents des Widgets erreichbar (nicht exportiert). */
    public static class Aktion extends android.content.BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent i) {
            String a = i.getAction();
            final Context app = c.getApplicationContext();
            if (TICK.equals(a)) {
                final String id = i.getStringExtra("id");
                final boolean wasDone = i.getBooleanExtra("done", false);
                if (id == null) return;
                final PendingResult pr = goAsync();
                background(pr::finish, app, () -> { tick(app, id, wasDone); refresh(app); });
            } else if (REFRESH.equals(a)) {
                final PendingResult pr = goAsync();
                background(pr::finish, app, () -> refresh(app));
            }
        }
    }
}
