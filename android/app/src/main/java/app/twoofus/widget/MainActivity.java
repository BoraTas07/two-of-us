package app.twoofus.widget;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.window.OnBackInvokedDispatcher;

import androidx.core.content.FileProvider;

import com.google.firebase.messaging.FirebaseMessaging;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

/** Two Of Us: siteyi kendi tam ekran penceresinde açar (tarayıcı değil, uygulama) */
public class MainActivity extends Activity {
    private static final int REQ_FILE = 1, REQ_LOC = 2, REQ_NOTIF = 3;
    private WebView web;
    private View statusBg, navBg;
    private ValueCallback<Uri[]> fileCb;
    private Uri cameraUri;
    private GeolocationPermissions.Callback geoCb;
    private String geoOrigin;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        statusBg = new View(this);
        navBg = new View(this);
        web = new WebView(this);
        statusBg.setBackgroundColor(Color.parseColor("#6E2328"));
        navBg.setBackgroundColor(Color.parseColor("#F2EFE8"));
        root.addView(statusBg, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0));
        root.addView(web, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(navBg, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0));
        root.setBackgroundColor(Color.parseColor("#F2EFE8"));
        setContentView(root);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        getWindow().setStatusBarColor(Color.TRANSPARENT);

        // Kenardan kenara ekran: üst ve alt sistem çubuklarının yeri kadar boşluk bırak
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int top, bottom, left, right;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets s = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime());
                top = s.top; bottom = s.bottom; left = s.left; right = s.right;
            } else {
                top = insets.getSystemWindowInsetTop(); bottom = insets.getSystemWindowInsetBottom();
                left = insets.getSystemWindowInsetLeft(); right = insets.getSystemWindowInsetRight();
            }
            statusBg.getLayoutParams().height = top;
            navBg.getLayoutParams().height = bottom;
            statusBg.requestLayout();
            navBg.requestLayout();
            v.setPadding(left, 0, right, 0);
            return insets;
        });
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        else root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        setBarIcons(false, true);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setGeolocationEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setUserAgentString(s.getUserAgentString() + " TwoOfUsApp/2");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        web.addJavascriptInterface(new Bridge(), "TwoOfUsApp");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.setDownloadListener((url, ua, cd, mime, len) -> openExternal(Uri.parse(url)));

        if (state != null) web.restoreState(state);
        else web.loadUrl(App.SITE + pathFrom(getIntent()));

        // Android 13+ (16'da zorunlu): geri hareketi önce sayfada geri gider, en baştaysa uygulamayı arka plana alır
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, () -> {
                if (web.canGoBack()) web.goBack();
                else moveTaskToBack(true);
            });
        }

        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF);
        setupPush();
    }

    private String pathFrom(Intent i) {
        String u = i == null ? null : i.getStringExtra("url");
        if (u == null || u.isEmpty()) return "/";
        if (u.startsWith(App.SITE)) return u.substring(App.SITE.length());
        return u.startsWith("/") ? u : "/";
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent.hasExtra("url")) web.loadUrl(App.SITE + pathFrom(intent));
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    private void setBarIcons(boolean lightStatusIcons, boolean darkNavIcons) {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            int a = (lightStatusIcons ? WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS : 0)
                    | (darkNavIcons ? WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS : 0);
            c.setSystemBarsAppearance(a, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
        }
    }

    private static boolean isLight(int color) {
        double l = (0.299 * Color.red(color) + 0.587 * Color.green(color) + 0.114 * Color.blue(color)) / 255;
        return l > 0.6;
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException ignored) {
        }
    }

    /** Sayfanın kullandığı küçük köprü: bildirim anahtarı ve tema rengi */
    private class Bridge {
        @JavascriptInterface
        public String getFcmToken() {
            return App.prefs(MainActivity.this).getString("fcm_token", "");
        }

        @JavascriptInterface
        public void setThemeColor(String head, String bg) {
            runOnUiThread(() -> {
                try {
                    int h = Color.parseColor(head);
                    statusBg.setBackgroundColor(h);
                    if (bg != null && !bg.isEmpty()) navBg.setBackgroundColor(Color.parseColor(bg));
                    setBarIcons(isLight(h), bg == null || bg.isEmpty() || isLight(Color.parseColor(bg)));
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void setThemeColor(String head) {
            setThemeColor(head, null);
        }

        /** Giriş yapmış kişinin widget bağlantısı: widget elle bağlamaya gerek kalmadan hesaba bağlanır. */
        @JavascriptInterface
        public void connectWidget(String url) {
            if (url == null || !url.startsWith(App.SITE + "/api/widget?t=")) return;
            SharedPreferences p = TwoOfUsWidget.prefs(MainActivity.this);
            if (url.equals(p.getString(TwoOfUsWidget.KEY_URL, null))) return;
            p.edit().putString(TwoOfUsWidget.KEY_URL, url)
                    .remove(TwoOfUsWidget.KEY_DATA)
                    .remove(TwoOfUsWidget.KEY_ERROR)
                    .apply();
            TwoOfUsWidget.refresh(getApplicationContext(), null);
        }

        /** Ana ekranda en az bir Two Of Us widget'ı var mı? */
        @JavascriptInterface
        public boolean widgetOnHome() {
            AppWidgetManager m = AppWidgetManager.getInstance(MainActivity.this);
            return m.getAppWidgetIds(new ComponentName(MainActivity.this, TwoOfUsWidget.class)).length > 0;
        }

        /** Telefonun "ana ekrana ekle" penceresini açar (destekleyen başlatıcılarda). */
        @JavascriptInterface
        public boolean addWidgetToHome() {
            AppWidgetManager m = AppWidgetManager.getInstance(MainActivity.this);
            if (!m.isRequestPinAppWidgetSupported()) return false;
            return m.requestPinAppWidget(new ComponentName(MainActivity.this, TwoOfUsWidget.class), null, null);
        }
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (App.SITE.equals(u.getScheme() + "://" + u.getHost())) return false;
            if ("twoofus".equals(u.getScheme())) {
                // Widget bağlama bağlantısı: bu uygulamanın kurulum ekranı
                startActivity(new Intent(Intent.ACTION_VIEW, u).setPackage(getPackageName()));
                return true;
            }
            openExternal(u);
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            CookieManager.getInstance().flush();
            sendTokenToPage();
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
            if (!req.isForMainFrame()) return;
            view.loadDataWithBaseURL(null,
                    "<html><body style='font-family:sans-serif;background:#f2efe8;color:#2a2622;display:flex;flex-direction:column;"
                            + "align-items:center;justify-content:center;height:90vh;text-align:center'>"
                            + "<div style='font-size:48px'>📡</div><h2>Bağlantı yok</h2><p>İnternete bağlanınca tekrar dene.</p>"
                            + "<button onclick=\"location.href='" + App.SITE + "/'\" style='padding:12px 24px;border-radius:14px;border:0;"
                            + "background:#6e2328;color:#fff;font-size:16px'>Tekrar dene</button></body></html>",
                    "text/html", "utf-8", null);
        }
    }

    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
            if (fileCb != null) fileCb.onReceiveValue(null);
            fileCb = cb;
            // Sayfa ne istiyorsa: fotoğraf (galeri + kamera) ya da başka dosya (ör. Firebase .json dosyaları)
            boolean images = true;
            for (String t : params.getAcceptTypes()) if (t != null && !t.isEmpty() && !t.startsWith("image/")) images = false;
            Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(images ? "image/*" : "*/*");
            Intent chooser = Intent.createChooser(pick, images ? "Fotoğraf seç" : "Dosya seç");
            cameraUri = null;
            if (images) try {
                File dir = new File(getCacheDir(), "camera");
                dir.mkdirs();
                File f = File.createTempFile("foto", ".jpg", dir);
                cameraUri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, cameraUri)
                        .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cam});
            } catch (Exception e) {
                cameraUri = null;
            }
            try {
                startActivityForResult(chooser, REQ_FILE);
            } catch (ActivityNotFoundException e) {
                fileCb = null;
                return false;
            }
            return true;
        }

        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
            if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                cb.invoke(origin, true, false);
            } else {
                geoCb = cb;
                geoOrigin = origin;
                requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOC);
            }
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_FILE || fileCb == null) return;
        Uri[] result = null;
        if (res == RESULT_OK) {
            if (data != null && data.getData() != null) result = new Uri[]{data.getData()};
            else if (cameraUri != null) result = new Uri[]{cameraUri};
        }
        fileCb.onReceiveValue(result);
        fileCb = null;
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
        super.onRequestPermissionsResult(req, perms, results);
        if (req == REQ_LOC && geoCb != null) {
            boolean ok = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
            geoCb.invoke(geoOrigin, ok, false);
            geoCb = null;
        }
    }

    // ---------------------------------------------------------------- bildirimler (Firebase)

    /** Firebase ayarlarını siteden alır (sonradan kurulsa da uygulamayı yeniden yüklemek gerekmez) */
    private void setupPush() {
        if (App.initFirebase(this)) fetchToken();
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(App.SITE + "/api/app/config").openConnection();
                c.setConnectTimeout(10000);
                c.setReadTimeout(10000);
                StringBuilder sb = new StringBuilder();
                try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream()))) {
                    String line;
                    while ((line = r.readLine()) != null) sb.append(line);
                }
                JSONObject fb = new JSONObject(sb.toString()).optJSONObject("firebase");
                if (fb == null) return;
                SharedPreferences.Editor e = App.prefs(this).edit();
                for (String k : new String[]{"apiKey", "appId", "projectId", "senderId"}) e.putString("fb_" + k, fb.getString(k));
                e.apply();
                runOnUiThread(() -> {
                    if (App.initFirebase(this)) fetchToken();
                });
            } catch (Exception ignored) {
            }
        }).start();
    }

    private void fetchToken() {
        try {
            FirebaseMessaging.getInstance().getToken().addOnCompleteListener(t -> {
                if (!t.isSuccessful() || t.getResult() == null) return;
                App.prefs(this).edit().putString("fcm_token", t.getResult()).apply();
                sendTokenToPage();
            });
        } catch (Exception ignored) {
        }
    }

    private void sendTokenToPage() {
        String tok = App.prefs(this).getString("fcm_token", "");
        if (tok.isEmpty() || web == null) return;
        web.evaluateJavascript("window.dispatchEvent(new CustomEvent('twoofus-token',{detail:" + JSONObject.quote(tok) + "}))", null);
    }
}
