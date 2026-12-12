package de.kunz.madhouse;

import android.app.Activity;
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
import android.webkit.JavascriptInterface;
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

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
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
        public void httpGet(final String id, final String adresse) {
            new Thread(() -> {
                int status = 0; String text = "";
                try {
                    URL u = new URL(adresse);
                    if (!"https".equals(u.getProtocol()) || !u.getHost().endsWith("adsb.lol")) throw new Exception("nicht erlaubt");
                    HttpURLConnection c = (HttpURLConnection) u.openConnection();
                    c.setConnectTimeout(8000); c.setReadTimeout(12000);
                    c.setRequestProperty("User-Agent", "MadhousePlanner/1.0 (privat)");
                    status = c.getResponseCode();
                    InputStream in = status < 400 ? c.getInputStream() : c.getErrorStream();
                    if (in != null) {
                        ByteArrayOutputStream b = new ByteArrayOutputStream();
                        byte[] buf = new byte[8192]; int n;
                        while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
                        text = b.toString("UTF-8");
                    }
                    c.disconnect();
                } catch (Exception e) { status = 0; }
                final String js = "window.__httpCb && window.__httpCb(" + JSONObject.quote(id) + "," + status + "," + JSONObject.quote(text) + ")";
                new Handler(Looper.getMainLooper()).post(() -> { if (web != null) web.evaluateJavascript(js, null); });
            }).start();
        }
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

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.evaluateJavascript("window.__mh && window.__mh.sync(true)", null);
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.onAndroidBack ? window.onAndroidBack() : false) ? 'ja' : 'nein'", v -> {
            if (v == null || !v.contains("ja")) finish();
        });
    }

    @Override
    protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
