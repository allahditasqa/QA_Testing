import subprocess, sys, time
sys.path.insert(0, ".")
import drive
P = "08311FDD4000MG"
def setdate(day):
    drive.adb(P, "shell", "am", "start", "-a", "android.settings.DATE_SETTINGS"); time.sleep(2)
    drive.adb(P, "shell", "input", "tap", "200", "880"); time.sleep(2)
    idx = day - 1 + 2
    x = 199 + 97 * (idx % 7) + 48; y = 1019 + 110 * (idx // 7) + 55
    drive.adb(P, "shell", "input", "tap", str(x), str(y)); time.sleep(1)
    drive.tap(P, "OK"); time.sleep(1)
    print(drive.adb(P, "shell", "date", "+%F %H:%M").strip())
setdate(int(sys.argv[1]))
