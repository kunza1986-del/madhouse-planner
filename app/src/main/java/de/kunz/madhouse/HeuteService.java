package de.kunz.madhouse;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.StrikethroughSpan;
import android.view.View;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;

import org.json.JSONArray;
import org.json.JSONObject;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** Zeilen der Heute-Liste im Widget. Abgehakte bleiben an ihrem Platz, durchgestrichen. */
public class HeuteService extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) { return new Fabrik(getApplicationContext()); }

    static class Fabrik implements RemoteViewsFactory {
        private final Context c;
        private final List<JSONObject> rows = new ArrayList<>();
        Fabrik(Context c) { this.c = c; }

        @Override public void onCreate() { }
        @Override public void onDestroy() { rows.clear(); }
        @Override public int getCount() { return rows.size(); }
        @Override public RemoteViews getLoadingView() { return null; }
        @Override public int getViewTypeCount() { return 1; }
        @Override public long getItemId(int i) { return rows.get(i).optString("id").hashCode(); }
        @Override public boolean hasStableIds() { return true; }

        @Override
        public void onDataSetChanged() {
            SharedPreferences p = HeuteWidget.prefs(c);
            List<JSONObject> r = new ArrayList<>();
            try {
                JSONArray open = HeuteWidget.arr(p, "open"), done = HeuteWidget.doneToday(p);
                for (int i = 0; i < open.length(); i++) r.add(open.getJSONObject(i).put("_d", false));
                for (int i = 0; i < done.length(); i++) r.add(done.getJSONObject(i).put("_d", true));
            } catch (Exception ignored) { }
            // Reihenfolge nach Fälligkeit, ohne Datum zuletzt; Abhaken verschiebt nichts
            r.sort((a, b) -> {
                long x = a.optLong("ts", 0), y = b.optLong("ts", 0);
                if (x == 0) x = Long.MAX_VALUE; if (y == 0) y = Long.MAX_VALUE;
                int k = Long.compare(x, y);
                return k != 0 ? k : a.optString("c").compareToIgnoreCase(b.optString("c"));
            });
            rows.clear(); rows.addAll(r);
        }

        private boolean nacht() { return (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES; }

        @Override
        public RemoteViews getViewAt(int i) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_row);
            if (i >= rows.size()) return v;
            JSONObject x = rows.get(i);
            boolean d = x.optBoolean("_d"), n = nacht();
            String text = x.optString("c");
            if (d) { SpannableString s = new SpannableString(text); s.setSpan(new StrikethroughSpan(), 0, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); v.setTextViewText(R.id.r_text, s); }
            else v.setTextViewText(R.id.r_text, text);
            v.setTextColor(R.id.r_text, c.getColor(d ? R.color.w_muted : R.color.w_ink));
            v.setImageViewResource(R.id.r_tick, d ? R.drawable.ic_w_check : R.drawable.ic_w_ring);
            v.setContentDescription(R.id.r_tick, (d ? "Erledigt, " : "Offen, ") + text);

            // Personen wie in der App, nachts heller
            String pk = x.optString("p"), name = "", col = null;
            switch (pk) {
                case "papa": name = "Papa"; col = n ? "#8DB4F2" : "#1D4F91"; break;
                case "mama": name = "Mama"; col = n ? "#6CC9D6" : "#2B8A9A"; break;
                case "luis": name = "Luis"; col = n ? "#E8B962" : "#B7832F"; break;
                case "malea": name = "Malea"; col = n ? "#E297C1" : "#9C4F78"; break;
            }
            String date = x.optString("date"), time = x.optString("time"), when = "";
            boolean late = false;
            if (!date.isEmpty() && !d) {
                LocalDate dd = LocalDate.parse(date), t = LocalDate.now();
                if (dd.isBefore(t)) { late = true; when = dd.equals(t.minusDays(1)) ? "seit gestern" : "seit " + dd.getDayOfMonth() + "." + dd.getMonthValue() + "."; }
                else if (!time.isEmpty()) when = time + " Uhr";
            } else if (d && !time.isEmpty()) when = time + " Uhr";
            String meta = name.isEmpty() ? when : (when.isEmpty() ? name : name + " · " + when);
            v.setViewVisibility(R.id.r_metarow, meta.isEmpty() ? View.GONE : View.VISIBLE);
            v.setTextViewText(R.id.r_meta, meta);
            v.setTextColor(R.id.r_meta, c.getColor(late ? R.color.w_late : R.color.w_muted));
            v.setViewVisibility(R.id.r_dot, col == null ? View.GONE : View.VISIBLE);
            if (col != null) v.setInt(R.id.r_dot, "setColorFilter", Color.parseColor(col));

            Intent fill = new Intent().putExtra("id", x.optString("id")).putExtra("done", d);
            v.setOnClickFillInIntent(R.id.r_root, fill);
            return v;
        }
    }
}
