package app.twoofus.widget;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/** Bildirimdeki "Tamamla", "Onayla" gibi butonlar: uygulamayı açmadan işlemi yapar */
public class ActionReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        final PendingResult pending = goAsync();
        final String action = intent.getStringExtra("action"), token = intent.getStringExtra("token");
        final int id = intent.getIntExtra("id", 0);
        new Thread(() -> {
            String title = "Bir sorun oldu", body = "Uygulamadan tekrar dene.";
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(App.SITE + "/api/bildirim").openConnection();
                c.setRequestMethod("POST");
                c.setDoOutput(true);
                c.setConnectTimeout(15000);
                c.setReadTimeout(20000);
                c.setRequestProperty("Content-Type", "application/json");
                JSONObject req = new JSONObject().put("action", action).put("token", token);
                try (OutputStream o = c.getOutputStream()) {
                    o.write(req.toString().getBytes(StandardCharsets.UTF_8));
                }
                InputStream in = c.getResponseCode() < 400 ? c.getInputStream() : c.getErrorStream();
                StringBuilder sb = new StringBuilder();
                try (BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = r.readLine()) != null) sb.append(line);
                }
                JSONObject res = new JSONObject(sb.toString());
                if (res.optBoolean("ok")) {
                    title = res.optString("title", "✓ Tamam");
                    body = res.optString("body", "");
                } else {
                    body = res.optString("message", body);
                }
            } catch (Exception ignored) {
            }
            Notification n = new Notification.Builder(ctx, App.CHANNEL)
                    .setSmallIcon(R.drawable.ic_stat).setColor(0xFF6E2328)
                    .setContentTitle(title).setContentText(body).setAutoCancel(true).setTimeoutAfter(8000).build();
            ctx.getSystemService(NotificationManager.class).notify(id, n);
            pending.finish();
        }).start();
    }
}
