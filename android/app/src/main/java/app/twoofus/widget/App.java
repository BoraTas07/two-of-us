package app.twoofus.widget;

import android.app.Application;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.SharedPreferences;

import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;

/** Uygulama açılışı: bildirim kanalı ve (ayarları daha önce alındıysa) Firebase */
public class App extends Application {
    static final String SITE = "https://two-of-us-tau.vercel.app";
    static final String CHANNEL = "genel";

    @Override
    public void onCreate() {
        super.onCreate();
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Bildirimler", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("Görev hatırlatmaları ve partnerinden gelenler");
        getSystemService(NotificationManager.class).createNotificationChannel(ch);
        initFirebase(this);
    }

    static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences("app", MODE_PRIVATE);
    }

    /** Firebase'i siteden alınıp saklanmış ayarlarla başlatır. Ayar yoksa false. */
    static boolean initFirebase(Context ctx) {
        if (!FirebaseApp.getApps(ctx).isEmpty()) return true;
        SharedPreferences p = prefs(ctx);
        String apiKey = p.getString("fb_apiKey", null), appId = p.getString("fb_appId", null);
        String projectId = p.getString("fb_projectId", null), sender = p.getString("fb_senderId", null);
        if (apiKey == null || appId == null || projectId == null || sender == null) return false;
        try {
            FirebaseApp.initializeApp(ctx, new FirebaseOptions.Builder()
                    .setApiKey(apiKey).setApplicationId(appId).setProjectId(projectId).setGcmSenderId(sender).build());
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
