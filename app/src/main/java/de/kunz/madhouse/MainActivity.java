package de.kunz.madhouse;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.os.PowerManager;
import java.util.Calendar;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.speech.RecognizerIntent;
import android.view.View;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;

/**
 * Madhouse Planner: zeigt die Web-App (assets/www/index.html) in einer WebView mit fester https-Herkunft.
 * Brücke "MadhouseAndroid": Bildschirm wach halten (Tablet-Hub, Einkaufsmodus), Spracheingabe, Vibration.
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int SPRACHE = 42;
    private WebView web;
    private boolean wach = false;
    private boolean vollbildAn = false;
    private FrameLayout wurzel;
    private WebView koch; // Browserfenster zum Kochen (ohne App-Schnittstelle)
    private volatile String start = ""; // "neu": aus dem Widget, gleich eine neue Aufgabe anlegen

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (state == null && getIntent() != null) start = String.valueOf(getIntent().getStringExtra("start")).equals("neu") ? "neu" : "";
        web = new WebView(this);
        boolean nacht = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        web.setBackgroundColor(Color.parseColor(nacht ? "#0A1220" : "#F2F5F9"));
        wurzel = new FrameLayout(this);
        wurzel.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(wurzel);
        // Im Vollbild (Tablet-Hub) verkleinert Android das Fenster nicht für die Tastatur:
        // deshalb die Tastaturhöhe selbst als Abstand unten setzen, damit Eingabefelder sichtbar bleiben.
        wurzel.setOnApplyWindowInsetsListener((v, ins) -> {
            int unten = 0;
            if (vollbildAn) {
                if (Build.VERSION.SDK_INT >= 30) unten = ins.getInsets(WindowInsets.Type.ime()).bottom;
                else unten = ins.getSystemWindowInsetBottom();
            }
            v.setPadding(0, 0, 0, unten);
            return ins;
        });

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                return loader.shouldInterceptRequest(req.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bruecke(), "MadhouseAndroid");

        if (state != null) web.restoreState(state);
        if (state == null || web.getUrl() == null) web.loadUrl("https://" + HOST + "/assets/www/index.html");
    }

    /** Wird aus JavaScript aufgerufen (window.MadhouseAndroid). */
    private class Bruecke {
        /** Heute-Liste für das Startbildschirm-Widget. */
        @JavascriptInterface
        public void widgetSync(final String json) {
            final android.content.Context app = getApplicationContext();
            new Thread(() -> HeuteWidget.fromWeb(app, json)).start();
        }

        /** Einmal abfragen, ob die App aus dem Widget mit „Neu“ gestartet wurde. */
        @JavascriptInterface
        public String takeStart() { String s = start; start = ""; return s; }

        @JavascriptInterface
        public void keepScreenOn(final boolean an) {
            runOnUiThread(() -> {
                wach = an;
                if (an) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                vollbild(an && istTablet());
            });
        }

        @JavascriptInterface
        public boolean isTablet() { return istTablet(); }

        /** Nachtruhe: Bildschirm darf ausgehen und wird sofort ganz dunkel; aus = normale Helligkeit, bleibt an. */
        @JavascriptInterface
        public void nightMode(final boolean dunkel) {
            runOnUiThread(() -> {
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                if (dunkel) {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    lp.screenBrightness = 0.01f;
                } else {
                    if (wach) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    lp.screenBrightness = WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
                }
                getWindow().setAttributes(lp);
            });
        }

        /** Hub darf über dem Sperrbildschirm erscheinen und den Bildschirm einschalten. */
        @JavascriptInterface
        public void hubWindow(final boolean an) {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(an); setTurnScreenOn(an); }
                else if (an) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
            });
        }

        /** Weckt den Bildschirm täglich zur angegebenen Uhrzeit (Stunde < 0 = Wecker aus). */
        @JavascriptInterface
        public void scheduleWake(int stunde, int minute) {
            AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
            PendingIntent pi = PendingIntent.getBroadcast(MainActivity.this, 7, new Intent(MainActivity.this, Wecker.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            if (am == null) return;
            am.cancel(pi);
            if (stunde < 0) return;
            Calendar c = Calendar.getInstance();
            c.set(Calendar.HOUR_OF_DAY, stunde); c.set(Calendar.MINUTE, minute); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0);
            if (c.getTimeInMillis() <= System.currentTimeMillis() + 30000) c.add(Calendar.DAY_OF_MONTH, 1);
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, c.getTimeInMillis(), pi);
            getSharedPreferences("madhouse", MODE_PRIVATE).edit().putInt("weckH", stunde).putInt("weckM", minute).apply();
        }

        // ----- Kochen: Rezeptseiten im eigenen Fenster, der Bildschirm bleibt dabei an -----
        @JavascriptInterface
        public void kochOpen(final String url, final int obenCss) { runOnUiThread(() -> kochZeigen(url, obenCss)); }
        @JavascriptInterface
        public void kochTop(final int obenCss) { runOnUiThread(() -> kochRand(obenCss)); }
        @JavascriptInterface
        public void kochGo(final String url) { runOnUiThread(() -> { if (koch != null && webAdresse(url)) koch.loadUrl(url); }); }
        @JavascriptInterface
        public void kochBack() { runOnUiThread(() -> { if (koch != null && koch.canGoBack()) koch.goBack(); }); }
        @JavascriptInterface
        public void kochReload() { runOnUiThread(() -> { if (koch != null) koch.reload(); }); }
        @JavascriptInterface
        public void kochHide(final boolean weg) { runOnUiThread(() -> { if (koch != null && koch.getTag() != null) koch.setVisibility(weg ? View.INVISIBLE : View.VISIBLE); }); }
        @JavascriptInterface
        public void kochClose() { runOnUiThread(() -> { if (koch != null) { koch.setTag(null); koch.setVisibility(View.GONE); koch.onPause(); } }); }

        @JavascriptInterface
        public void vibrate(int ms) {
            try {
                Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (v != null) v.vibrate(VibrationEffect.createOneShot(Math.max(5, Math.min(ms, 200)), VibrationEffect.DEFAULT_AMPLITUDE));
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public void listen() {
            runOnUiThread(() -> {
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "de-DE");
                i.putExtra(RecognizerIntent.EXTRA_PROMPT, "Was soll auf die Liste?");
                try { startActivityForResult(i, SPRACHE); }
                catch (Exception e) { web.evaluateJavascript("window.onSpeechFail && window.onSpeechFail()", null); }
            });
        }

        /** Holt Daten ohne CORS-Grenzen (nur freigegebene Server), Antwort über window.__httpCb(id, status, text). */
        @JavascriptInterface
        public void httpGet(final String id, final String adresse) { request(id, "GET", adresse, "{}", "", false); }

        /** Server freigeben (z. B. Home Assistant im Heimnetz); gilt dauerhaft. */
        @JavascriptInterface
        public void allowHost(String host) {
            if (host == null || host.isEmpty()) return;
            android.content.SharedPreferences p = getSharedPreferences("madhouse", MODE_PRIVATE);
            java.util.Set<String> s = new java.util.HashSet<>(p.getStringSet("hosts", new java.util.HashSet<>()));
            s.add(host.toLowerCase());
            p.edit().putStringSet("hosts", s).apply();
        }

        /** Allgemeine Anfrage; b64 = Antwort als Base64 (Bilder). Antwort über window.__httpCb(id, status, text). */
        @JavascriptInterface
        public void request(final String id, final String methode, final String adresse, final String kopf, final String inhalt, final boolean b64) {
            new Thread(() -> {
                int status = 0; String text = "";
                try {
                    URL u = new URL(adresse);
                    String m = methode, body = inhalt;
                    HttpURLConnection c = null;
                    // Weiterleitungen selbst verfolgen (z. B. Google Apps Script), jedes Ziel muss erlaubt sein
                    for (int hop = 0; hop < 6; hop++) {
                        if (!erlaubt(u)) throw new Exception("nicht erlaubt");
                        c = (HttpURLConnection) u.openConnection();
                        c.setInstanceFollowRedirects(false);
                        c.setConnectTimeout(8000); c.setReadTimeout(20000);
                        c.setRequestMethod(m);
                        c.setRequestProperty("User-Agent", "MadhousePlanner/1.0 (privat)");
                        JSONObject h = new JSONObject(kopf == null || kopf.isEmpty() ? "{}" : kopf);
                        java.util.Iterator<String> it = h.keys();
                        while (it.hasNext()) { String k = it.next(); c.setRequestProperty(k, h.getString(k)); }
                        if (body != null && !body.isEmpty() && !"GET".equals(m)) {
                            c.setDoOutput(true);
                            c.getOutputStream().write(body.getBytes("UTF-8"));
                        }
                        status = c.getResponseCode();
                        if (status < 300 || status >= 400) break;
                        String loc = c.getHeaderField("Location");
                        c.disconnect();
                        if (loc == null) break;
                        u = new URL(u, loc);
                        if (status != 307 && status != 308) { m = "GET"; body = null; }
                    }
                    InputStream in = status < 400 ? c.getInputStream() : c.getErrorStream();
                    if (in != null) {
                        ByteArrayOutputStream b = new ByteArrayOutputStream();
                        byte[] buf = new byte[8192]; int n;
                        while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
                        text = b64 ? android.util.Base64.encodeToString(b.toByteArray(), android.util.Base64.NO_WRAP) : b.toString("UTF-8");
                    }
                    c.disconnect();
                } catch (Exception e) { status = 0; }
                final String js = "window.__httpCb && window.__httpCb(" + JSONObject.quote(id) + "," + status + "," + JSONObject.quote(text) + ")";
                new Handler(Looper.getMainLooper()).post(() -> { if (web != null) web.evaluateJavascript(js, null); });
            }).start();
        }
    }

    private boolean erlaubt(URL u) {
        String h = u.getHost().toLowerCase(), pr = u.getProtocol();
        if (!"https".equals(pr) && !"http".equals(pr)) return false;
        if (h.endsWith("adsb.lol") || h.equals("calendar.google.com") || h.equals("script.google.com") || h.equals("script.googleusercontent.com")) return "https".equals(pr);
        java.util.Set<String> s = getSharedPreferences("madhouse", MODE_PRIVATE).getStringSet("hosts", new java.util.HashSet<>());
        return s.contains(h);
    }

    private boolean istTablet() {
        return getResources().getConfiguration().smallestScreenWidthDp >= 600;
    }

    @SuppressWarnings("deprecation")
    private void vollbild(boolean an) {
        vollbildAn = an;
        View d = getWindow().getDecorView();
        if (an) d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        else d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        if (wurzel != null) { wurzel.setPadding(0, 0, 0, 0); wurzel.requestApplyInsets(); }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && wach && istTablet()) vollbild(true);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != SPRACHE) return;
        String text = "";
        if (res == RESULT_OK && data != null) {
            ArrayList<String> r = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (r != null && !r.isEmpty()) text = r.get(0);
        }
        web.evaluateJavascript("window.onSpeech && window.onSpeech(" + JSONObject.quote(text) + ")", null);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    private static boolean webAdresse(String u) { return u != null && (u.startsWith("https://") || u.startsWith("http://")); }

    private void kochRand(int obenCss) {
        if (koch == null) return;
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) koch.getLayoutParams();
        lp.topMargin = Math.round(Math.max(0, obenCss) * getResources().getDisplayMetrics().density);
        koch.setLayoutParams(lp);
    }

    private void kochZeigen(String url, int obenCss) {
        if (koch == null) {
            koch = new WebView(this);
            WebSettings ks = koch.getSettings();
            ks.setJavaScriptEnabled(true);
            ks.setDomStorageEnabled(true);
            ks.setAllowFileAccess(false);
            ks.setAllowContentAccess(false);
            ks.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            ks.setSupportZoom(true); ks.setBuiltInZoomControls(true); ks.setDisplayZoomControls(false);
            ks.setLoadWithOverviewMode(true); ks.setUseWideViewPort(true);
            ks.setSupportMultipleWindows(false);
            CookieManager.getInstance().setAcceptCookie(true);
            CookieManager.getInstance().setAcceptThirdPartyCookies(koch, true); // Anmeldung bei Cookidoo & Co. bleibt erhalten
            koch.setBackgroundColor(Color.WHITE);
            koch.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                    Uri u = r.getUrl(); String sch = u.getScheme() == null ? "" : u.getScheme();
                    if ("http".equals(sch) || "https".equals(sch)) return false;
                    try { // andere Schemata (App-Links, Mail, Telefon) an passende Apps geben
                        Intent i = "intent".equals(sch) ? Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME) : new Intent(Intent.ACTION_VIEW, u);
                        i.addCategory(Intent.CATEGORY_BROWSABLE); i.setComponent(null); i.setSelector(null);
                        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(i);
                    } catch (Exception e) { }
                    return true;
                }
                @Override public void onPageStarted(WebView v, String u, android.graphics.Bitmap f) { kochMelden(true); }
                @Override public void onPageFinished(WebView v, String u) { kochMelden(false); }
            });
            koch.setWebChromeClient(new WebChromeClient() {
                @Override public void onReceivedTitle(WebView v, String t) { kochMelden(v.getProgress() < 100); }
            });
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT);
            wurzel.addView(koch, lp);
        }
        kochRand(obenCss);
        koch.setTag("offen");
        koch.setVisibility(View.VISIBLE);
        koch.onResume();
        if (webAdresse(url) && !url.equals(koch.getUrl())) koch.loadUrl(url);
        kochMelden(koch.getProgress() < 100);
    }

    private void kochMelden(boolean laedt) {
        if (koch == null || web == null) return;
        try {
            JSONObject o = new JSONObject();
            o.put("url", koch.getUrl() == null ? "" : koch.getUrl());
            o.put("title", koch.getTitle() == null ? "" : koch.getTitle());
            o.put("back", koch.canGoBack());
            o.put("load", laedt);
            web.evaluateJavascript("window.onKoch && window.onKoch(" + o + ")", null);
        } catch (Exception e) { }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if ("neu".equals(intent.getStringExtra("start")) && web != null) {
            start = "";
            web.evaluateJavascript("window.__mh && window.__mh.neu && window.__mh.neu()", null);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (koch != null && koch.getTag() != null) koch.onResume();
        web.onResume();
        web.evaluateJavascript("window.__mh && window.__mh.sync(true)", null);
    }

    @Override
    protected void onPause() {
        if (koch != null) koch.onPause();
        web.onPause();
        super.onPause();
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (koch != null && koch.getTag() != null) { // im Browserfenster: erst zurück blättern, dann schließen
            if (koch.getVisibility() == View.VISIBLE && koch.canGoBack()) koch.goBack();
            else web.evaluateJavascript("window.kochClose && window.kochClose()", null);
            return;
        }
        web.evaluateJavascript("(window.onAndroidBack ? window.onAndroidBack() : false) ? 'ja' : 'nein'", v -> {
            if (v == null || !v.contains("ja")) finish();
        });
    }

    @Override
    protected void onDestroy() {
        if (koch != null) { koch.destroy(); koch = null; }
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }

    /** Morgens: Bildschirm einschalten und den Hub nach vorne holen, dann für den nächsten Tag neu stellen. */
    public static class Wecker extends BroadcastReceiver {
        @Override
        public void onReceive(Context ctx, Intent intent) {
            try {
                PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
                @SuppressWarnings("deprecation")
                PowerManager.WakeLock wl = pm.newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE, "madhouse:wecker");
                wl.acquire(15000);
            } catch (Exception ignored) { }
            try {
                Intent i = new Intent(ctx, MainActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                ctx.startActivity(i);
            } catch (Exception ignored) { }
            try {
                android.content.SharedPreferences p = ctx.getSharedPreferences("madhouse", Context.MODE_PRIVATE);
                int h = p.getInt("weckH", -1), m = p.getInt("weckM", 0);
                if (h >= 0) {
                    AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                    PendingIntent pi = PendingIntent.getBroadcast(ctx, 7, new Intent(ctx, Wecker.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                    Calendar c = Calendar.getInstance();
                    c.add(Calendar.DAY_OF_MONTH, 1);
                    c.set(Calendar.HOUR_OF_DAY, h); c.set(Calendar.MINUTE, m); c.set(Calendar.SECOND, 0);
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, c.getTimeInMillis(), pi);
                }
            } catch (Exception ignored) { }
        }
    }
}
