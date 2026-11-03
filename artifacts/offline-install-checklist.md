# Offline clinic install checklist (one Windows PC, no internet, lifetime sale)

Release in the kit: **v0.1.57**, with an installer patched to (1) need **no license** and (2) **start by itself at every sign-in**.
Lifetime install = licensing and per-clinic module checks are switched off, so every module works and nothing expires.

Checked on the Mac: the bundle files match their manifest hashes, the Windows engines and the app files for the no-Docker route are assembled.
**Tested in CI on a real Windows machine (Windows Server 2025, Windows PowerShell 5.1):** the no-Docker script `Install-Native.ps1` ran start to finish and the app answered (health 200, home page 200); running it a second time was also safe.
**Not tested:** the Docker route (CI machines cannot run Linux containers), a restart/sign-in start-up, the Visual C++ install (already present on that machine), and weak 4 GB hardware. So tomorrow is the first live run of those.

---

## A. Kit contents (folder `DentalERP-Kit` on the disk)

| Item | What it is |
| --- | --- |
| `dental-erp-offline\` | Docker route: installer scripts, license agent (unused), app and MySQL images |
| `Docker Desktop Installer.exe` | Docker Desktop for Windows |
| `wsl.3.0.5.0.x64.msi` | WSL installer (Docker needs it) |
| `native-fallback\` | **No-Docker route**: app, Node, MySQL, start scripts (section H) |
| `offline-install-checklist.md` | This file |

## B. Before you leave

- [ ] Disk ejected properly from Finder.
- [ ] 8 GB DDR3 RAM kit (check the PC's RAM type), plus a fallback PC (8 GB or more, Windows 10/11 64-bit).
- [ ] Mouse, keyboard, small screwdriver.
- [ ] Optional: a dry run on any Windows 10/11 PC (the install has never been run on Windows).

## C. At the clinic: check the PC first (10 minutes)

- [ ] `winver`: Windows 10 (recent) or 11, **64-bit**. Windows 7, 8 or 32-bit: no Docker, and Node 22 will not run either. Use the fallback PC.
- [ ] RAM. 4 GB is too small for Docker Desktop. It is **enough for the no-Docker route (H)**. So with 4 GB use H, or fit 8 GB and use Docker (D).
- [ ] Virtualization enabled (Task Manager, Performance, CPU). Only matters for the Docker route.
- [ ] 20 GB or more free disk.
- [ ] You have the clinic name, admin name and staff list.

## D. Docker route (no license, auto-start)

1. [ ] Copy `DentalERP-Kit` to the PC Desktop (do not run from the disk).
2. [ ] PowerShell **as Administrator**:
   ```powershell
   dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
   dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart
   ```
   Restart the PC.
3. [ ] Double-click `wsl.3.0.5.0.x64.msi`.
4. [ ] Run `Docker Desktop Installer.exe` (keep "Use WSL 2" ticked). Restart if asked. Start Docker Desktop, accept its terms, wait until it says running.
5. [ ] PowerShell **as Administrator**, in the `dental-erp-offline` folder:
   ```powershell
   Set-ExecutionPolicy -Scope Process Bypass
   .\Install-Offline.ps1 -LanMode LocalOnly -NoLicense
   ```
   It loads the images, starts the system, and registers a **start-up task**: whenever someone signs in, Docker Desktop starts, the system starts, and a "Starting the clinic system..." page opens in the browser and switches to the app by itself when ready.
   Wait for "Dental ERP is ready" (several minutes on old hardware).
6. [ ] Open `http://localhost`. Create the administrator and clinic. Add users and roles.
7. [ ] Restart Windows and sign in: the browser page should open on its own. Look at `C:\ProgramData\SunnySmile\DentalERP\startup.log` if it does not.
8. [ ] Optional, so the PC goes straight to the system after power-on with no password screen: Windows auto sign-in (`netplwiz`, untick "Users must enter a user name and password"). Only do this if the owner agrees, since it removes the Windows password screen.

There is **no license step** and **no backup** for this client (decided). Tell the owner clearly, in writing, that no backup is set up (see G).

## E. Prove it works before you leave

- [ ] Create a test patient, an appointment and an invoice, then delete them.
- [ ] Restart Windows: the system opens by itself after sign-in.
- [ ] Unplug any internet: it must still work.
- [ ] Write `http://localhost` on a card for the owner.

## F. Common problems (Docker route)

| Problem | Fix |
| --- | --- |
| Windows 7, 32-bit, or very old Windows 10 | Docker will not install. Use the no-Docker route (H) or the fallback PC. |
| PC is very slow or freezes | RAM. Fit 8 GB, or switch to the no-Docker route (H), which is much lighter. |
| "Virtualization not enabled" or WSL error 0x80070003 / 0x80370102 | BIOS (F2, Del or F10 at power-on): enable **Intel Virtualization Technology (VT-x)**, save, reboot. |
| "Running scripts is disabled" | `Set-ExecutionPolicy -Scope Process Bypass` in that window, then rerun. |
| Installer: "Docker Desktop is not installed" / "not running" | Start Docker Desktop, wait for "running", rerun the installer. |
| Docker or WSL asks to download or update | Install the `wsl.3.0.5.0.x64.msi` from the kit, restart, retry. |
| Installer: bundle integrity failure | A file was damaged in copying. Recopy the `dental-erp-offline` folder from the disk. |
| `localhost` does not open | `cd C:\ProgramData\SunnySmile\DentalERP`, then `docker compose ps` and `docker compose logs --tail=100 app mysql`. Allow 2 minutes after sign-in. |
| Nothing starts after a restart | Open `startup.log` (same folder). Check Docker Desktop is installed under `C:\Program Files\Docker\Docker`. Run the task by hand: `schtasks /run /tn SunnySmile-DentalERP-Start`. |
| Docker asks you to sign in | Skip it. Sign-in is not needed. |
| Browser does not open at sign-in | Open `C:\ProgramData\SunnySmile\DentalERP\starting.html`. Check a default browser is set. |
| Windows clock wrong | Fix the date and time (licensing is off here, but dates matter for records). |

## G. Hand-over

- [ ] Give the admin password to the owner in person only. Write no password in chat or on paper left at the clinic.
- [ ] Say in writing: lifetime install, **no license, no expiry**; **no backup is set up**, so if the disk fails the data is lost; updates are delivered by you on site by USB.
- [ ] Private record: clinic name, install date, version (0.1.57), PC model and RAM, which route (Docker or no-Docker). No passwords.

---

## H. No-Docker route (use if Docker/WSL is a blocker, or the PC has only 4 GB)

This runs the same app with Windows Node.js and Windows MySQL, with no Docker, no WSL and no virtualization. It uses about 1 GB of RAM, so it suits the weak PC. **Not tested on Windows yet.** Everything needed is in `native-fallback\` on the disk:

`app.zip` (the app, with Windows database engines), `node-v22.23.5-win-x64.zip`, `mysql-8.4.13-winx64.zip`, `vc_redist.x64.exe`, `Install-Native.ps1`, `start-dental-erp.cmd`, `my.ini`, `starting.html`, `Clinic System.url`.

Everything installs to `C:\DentalERP`. Needs Windows 10 (1809 or later) or 11, 64-bit.

### H0. Quick way: one script (try this first)

Copy `native-fallback` to the PC, open PowerShell **as Administrator** in that folder, and run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\Install-Native.ps1
```

It does steps 1 to 8 below by itself: Visual C++ runtime, Node.js, MySQL as a service, passwords, database and user, tables, start-up, then starts the app and opens `http://localhost`. It is safe to run again if it stops part way. If port 80 is taken, use `.\Install-Native.ps1 -Port 3000`. On a problem it stops and says what failed, and the logs are `C:\DentalERP\migrate.log` and `C:\DentalERP\app.log`. After it finishes, go to step 9.
**Tested once in CI on Windows Server 2025 (see top).** If it fails and you cannot fix it quickly, do the manual steps below, which are the same commands one by one.

### Manual steps (same thing, by hand)

1. **Visual C++ runtime** (MySQL needs it): run `vc_redist.x64.exe`, Install, restart if asked.
2. **Unpack.** PowerShell **as Administrator**. Replace `E:\...` with the kit's path:
   ```powershell
   $kit = 'E:\DentalERP-Kit\native-fallback'
   New-Item -ItemType Directory -Force C:\DentalERP | Out-Null
   Copy-Item "$kit\start-dental-erp.cmd","$kit\my.ini","$kit\starting.html","$kit\Clinic System.url" C:\DentalERP\
   tar -xf "$kit\node-v22.23.5-win-x64.zip" -C C:\DentalERP
   Rename-Item C:\DentalERP\node-v22.23.5-win-x64 node
   tar -xf "$kit\mysql-8.4.13-winx64.zip" -C C:\DentalERP
   Rename-Item C:\DentalERP\mysql-8.4.13-winx64 mysql
   New-Item -ItemType Directory C:\DentalERP\app | Out-Null
   tar -xf "$kit\app.zip" -C C:\DentalERP\app
   ```
   (`tar` is built into Windows 10 and 11. Unpacking the app takes a few minutes on a slow disk.)
3. **Make passwords** (keep this PowerShell window open until step 5 is done):
   ```powershell
   function New-Secret($n) { $b = New-Object byte[] $n; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); ($b | ForEach-Object { $_.ToString('x2') }) -join '' }
   $db = New-Secret 16; $root = New-Secret 16; $auth = New-Secret 32
   "set DB_PASSWORD=$db`r`nset ROOT_PASSWORD=$root`r`nset AUTH_SECRET=$auth" | Set-Content C:\DentalERP\secrets.cmd -Encoding ascii
   icacls C:\DentalERP\secrets.cmd /inheritance:r /grant "SYSTEM:F" "Administrators:F"
   ```
4. **Set up MySQL** (installs it as a Windows service that starts with the PC):
   ```powershell
   cd C:\DentalERP\mysql\bin
   .\mysqld --defaults-file=C:\DentalERP\my.ini --initialize-insecure --console
   .\mysqld --install DentalMySQL --defaults-file=C:\DentalERP\my.ini
   Set-Service DentalMySQL -StartupType Automatic
   Start-Service DentalMySQL
   ```
5. **Create the database and user** (same window, so `$db` and `$root` are still set):
   ```powershell
   .\mysql.exe -uroot -e "CREATE DATABASE dental_erp CHARACTER SET utf8mb4; CREATE USER 'dental'@'localhost' IDENTIFIED BY '$db'; CREATE USER 'dental'@'127.0.0.1' IDENTIFIED BY '$db'; GRANT ALL ON dental_erp.* TO 'dental'@'localhost'; GRANT ALL ON dental_erp.* TO 'dental'@'127.0.0.1'; ALTER USER 'root'@'localhost' IDENTIFIED BY '$root';"
   ```
6. **Create the tables** (database migrations):
   ```powershell
   cd C:\DentalERP\app
   $env:DATABASE_URL = "mysql://dental:$db@127.0.0.1:3306/dental_erp"
   $env:PRISMA_QUERY_ENGINE_LIBRARY = 'C:\DentalERP\app\node_modules\.prisma\client\query_engine-windows.dll.node'
   $env:PRISMA_SCHEMA_ENGINE_BINARY = 'C:\DentalERP\app\node_modules\@prisma\engines\schema-engine-windows.exe'
   C:\DentalERP\node\node.exe node_modules\prisma\build\index.js migrate deploy
   ```
   It should end with "All migrations have been successfully applied".
7. **Try it:** `cmd /c C:\DentalERP\start-dental-erp.cmd`, then open `http://localhost`. Press Ctrl+C in that window when you have seen the login page.
8. **Make it automatic:**
   ```powershell
   schtasks /create /tn "DentalERP-App" /tr "C:\DentalERP\start-dental-erp.cmd" /sc onstart /ru SYSTEM /rl highest /f
   Copy-Item "C:\DentalERP\Clinic System.url" "$env:ProgramData\Microsoft\Windows\Start Menu\Programs\StartUp\"
   schtasks /run /tn "DentalERP-App"
   ```
   The app starts with Windows (no sign-in needed). At each sign-in the "Starting..." page opens and switches to the system when ready.
9. Create the administrator and clinic at `http://localhost`, then do section E (tests) and G (hand-over).

Where things are: app log `C:\DentalERP\app.log`; database files `C:\DentalERP\mysql-data`; uploaded patient files `C:\DentalERP\app\uploads`.

### Problems on the no-Docker route

| Problem | Fix |
| --- | --- |
| MySQL "VCRUNTIME140.dll" / "MSVCP140.dll" missing | Run `vc_redist.x64.exe` (step 1) and retry. |
| `mysqld --initialize-insecure` fails | Read the newest `*.err` file in `C:\DentalERP\mysql-data`. If the folder has files from a failed attempt, delete the folder (it is new, with no data) and repeat step 4. |
| `Start-Service DentalMySQL` fails | Check the `.err` file. Common cause: port 3306 used by another MySQL. Change `port=` in `my.ini` and in the `DATABASE_URL` lines (steps 6 and `start-dental-erp.cmd`). |
| Step 6: "Can't reach database server" | `Get-Service DentalMySQL` must be Running. Check `$db` is still set (`$db`), otherwise redo steps 3 and 5. |
| Step 6: engine not found | The two `PRISMA_...` lines were not set in this window. Set them again and retry. |
| `localhost` does not open, `app.log` shows "EADDRINUSE" | Port 80 is used by something else. In `start-dental-erp.cmd` change `PORT=80` to `PORT=3000`, and use `http://localhost:3000` (also change it in `starting.html`). |
| `app.log` shows a Prisma / "query engine" error | Same as step 6: check the two engine paths exist in `C:\DentalERP\app\node_modules`. |
| App works but pictures/optimised images fail | The `sharp` image library did not load. Not critical; patient data is unaffected. |
| Nothing starts after a restart | `schtasks /query /tn DentalERP-App` and `Get-Service DentalMySQL`. Start both by hand and read `app.log`. |
| Need to wipe and retry | Stop the service, delete `C:\DentalERP\mysql-data`, repeat steps 4 to 6. Do this only while the database is empty. |
| Windows too old for Node 22 | Windows 7/8 cannot run it. Use the fallback PC. |

Real data has not been placed in either route yet, so nothing here has been proven with patient data.
