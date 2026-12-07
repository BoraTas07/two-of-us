package app.twoofus.widget;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Map;

/** Firebase'den gelen bildirimi gösterir (butonlarıyla birlikte) */
public class PushService extends FirebaseMessagingService {
    @Override
    public void onNewToken(String token) {
        App.prefs(this).edit().putString("fcm_token", token).apply();
    }

    @Override
    public void onMessageReceived(RemoteMessage m) {
        Map<String, String> d = m.getData();
        show(this, d.get("title"), d.get("body"), d.get("url"), d.get("tag"), d.get("actions"), d.get("token"));
    }

    static int idFor(String tag) {
        return tag == null || tag.isEmpty() ? (int) (System.currentTimeMillis() % 100000) : tag.hashCode();
    }

    static void show(Context ctx, String title, String body, String url, String tag, String actions, String token) {
        int id = idFor(tag);
        Intent open = new Intent(ctx, MainActivity.class).putExtra("url", url == null ? "/" : url)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap = PendingIntent.getActivity(ctx, id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = new Notification.Builder(ctx, App.CHANNEL)
                .setSmallIcon(R.drawable.ic_stat)
                .setColor(0xFF6E2328)
                .setContentTitle(title == null ? "Two Of Us" : title)
                .setContentText(body == null ? "" : body)
                .setStyle(new Notification.BigTextStyle().bigText(body == null ? "" : body))
                .setAutoCancel(true)
                .setContentIntent(tap);
        try {
            JSONArray arr = new JSONArray(actions == null ? "[]" : actions);
            for (int i = 0; i < arr.length() && i < 3 && token != null && !token.isEmpty(); i++) {
                JSONObject a = arr.getJSONObject(i);
                Intent act = new Intent(ctx, ActionReceiver.class)
                        .putExtra("action", a.getString("action")).putExtra("token", token).putExtra("id", id);
                PendingIntent pi = PendingIntent.getBroadcast(ctx, id * 10 + i, act, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                b.addAction(new Notification.Action.Builder(null, a.getString("title"), pi).build());
            }
        } catch (Exception ignored) {
        }
        ctx.getSystemService(NotificationManager.class).notify(id, b.build());
    }
}
