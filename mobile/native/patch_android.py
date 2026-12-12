# Встраивает нативные части Н-Мс в сгенерированный Capacitor Android-проект
import os, re, shutil, sys
root = os.path.dirname(os.path.abspath(__file__))
android = sys.argv[1]  # mobile/android
main = os.path.join(android, 'app/src/main')
pkg_dir = os.path.join(main, 'java/com/nms/messenger')
os.makedirs(pkg_dir, exist_ok=True)
for f in os.listdir(os.path.join(root, 'java')):
    shutil.copy(os.path.join(root, 'java', f), os.path.join(pkg_dir, f))
# Kotlin MainActivity, если вдруг сгенерирован, мешает нашей Java-версии
kt = os.path.join(pkg_dir, 'MainActivity.kt')
if os.path.exists(kt): os.remove(kt)
for sub in os.listdir(os.path.join(root, 'res')):
    dst = os.path.join(main, 'res', sub); os.makedirs(dst, exist_ok=True)
    for f in os.listdir(os.path.join(root, 'res', sub)):
        shutil.copy(os.path.join(root, 'res', sub, f), os.path.join(dst, f))
raw = os.path.join(main, 'res/raw'); os.makedirs(raw, exist_ok=True)
shutil.copy(sys.argv[2], os.path.join(raw, 'nms_notify.mp3'))

mf = os.path.join(main, 'AndroidManifest.xml')
s = open(mf, encoding='utf-8').read()
perms = ['RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS', 'POST_NOTIFICATIONS', 'VIBRATE', 'READ_MEDIA_IMAGES',
         'READ_MEDIA_VIDEO', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_REMOTE_MESSAGING',
         'RECEIVE_BOOT_COMPLETED', 'REQUEST_IGNORE_BATTERY_OPTIMIZATIONS', 'WAKE_LOCK', 'CAMERA']
for p in perms:
    if f'android.permission.{p}"' not in s:
        s = s.replace('</manifest>', f'    <uses-permission android:name="android.permission.{p}" />\n</manifest>')
comp = '''
        <service android:name=".NmsPushService" android:exported="false"
            android:foregroundServiceType="remoteMessaging" />
        <receiver android:name=".NmsBootReceiver" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
    </application>'''
# камера необязательна (звонки и кружки), а для голоса нужны службы распознавания и озвучки
if 'android.hardware.camera' not in s:
    s = s.replace('<application', '<uses-feature android:name="android.hardware.camera" android:required="false" />\n    <application', 1)
if '<queries>' not in s:
    s = s.replace('<application', '''<queries>
        <intent><action android:name="android.speech.RecognitionService" /></intent>
        <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>
    </queries>
    <application''', 1)
if 'NmsPushService' not in s:
    s = s.replace('</application>', comp.lstrip('\n'), 1)
open(mf, 'w', encoding='utf-8').write(s)
print(s)
