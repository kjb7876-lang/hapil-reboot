package kr.hapil.arcade;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * 세이브 파일 내보내기. 앱 안의 웹 화면(WebView)은 파일 내려받기를 못 하므로 안드로이드의 '저장 위치 고르기' 창으로 쓴다.
 * 사용자가 고른 파일 하나에만 쓰므로 저장소 권한이 필요 없다. 부르는 쪽은 src/arcade-save-v43.js deliver().
 *  - save({name, data}) → {saved}: 고르지 않고 닫으면 saved=false, 쓰다가 실패하면 reject.
 */
@CapacitorPlugin(name = "HapilFiles")
public class HapilFilesPlugin extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        if (call.getString("data") == null) { call.reject("no data"); return; }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json")
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "HAPIL-save.json"));
        try {
            startActivityForResult(call, intent, "picked");
        } catch (RuntimeException e) { // 파일 고르기 앱이 없는 기기
            call.reject("no file picker", e);
        }
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri uri = result.getResultCode() == Activity.RESULT_OK && result.getData() != null ? result.getData().getData() : null;
        if (uri == null) { call.resolve(new JSObject().put("saved", false)); return; }
        try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "wt")) {
            if (out == null) { call.reject("cannot open"); return; }
            out.write(call.getString("data", "").getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            call.reject("write failed", e);
            return;
        }
        call.resolve(new JSObject().put("saved", true));
    }
}
