import { codes, rows } from "../src/catalog.js";
const phrases = new Map(
  rows(`
Sign in|Iniciar sesión|साइन इन करें|Entrar|Anmelden|Connexion|Masuk|تسجيل الدخول
Create account|Crear cuenta|खाता बनाएँ|Criar conta|Konto erstellen|Créer un compte|Buat akun|إنشاء حساب
Sign out|Cerrar sesión|साइन आउट करें|Sair|Abmelden|Déconnexion|Keluar|تسجيل الخروج
Reset password|Restablecer contraseña|पासवर्ड रीसेट करें|Redefinir senha|Passwort zurücksetzen|Réinitialiser le mot de passe|Atur ulang sandi|إعادة ضبط كلمة المرور
`).map((row) => [row[0], row]),
);
const values = `
email|Email|Correo|ईमेल|E-mail|E-Mail|E-mail|Email|البريد الإلكتروني
password|Password|Contraseña|पासवर्ड|Senha|Passwort|Mot de passe|Kata sandi|كلمة المرور
confirm|Confirm password|Confirmar contraseña|पासवर्ड दोहराएँ|Confirmar senha|Passwort bestätigen|Confirmer le mot de passe|Ulangi sandi|تأكيد كلمة المرور
new|New password|Nueva contraseña|नया पासवर्ड|Nova senha|Neues Passwort|Nouveau mot de passe|Sandi baru|كلمة مرور جديدة
forgot|Forgot password?|¿Olvidaste la contraseña?|पासवर्ड भूल गए?|Esqueceu a senha?|Passwort vergessen?|Mot de passe oublié ?|Lupa sandi?|نسيت كلمة المرور؟
code|Recovery code|Código de recuperación|रिकवरी कोड|Código de recuperação|Wiederherstellungscode|Code de récupération|Kode pemulihan|رمز الاسترداد
welcome|Sync your progress and play rated matches.|Sincroniza tu progreso y juega partidas clasificadas.|अपनी प्रगति सेव करें और रेटेड मैच खेलें।|Salve seu progresso e jogue partidas ranqueadas.|Fortschritt synchronisieren und gewertet spielen.|Synchronisez vos progrès et jouez des parties classées.|Sinkronkan progres dan mainkan laga berperingkat.|زامن تقدمك والعب مباريات مصنفة.
join|Use your own email as a login ID. You’ll get a recovery code instead of a reset email. Existing accounts stay separate.|Usa tu correo como identificador. Recibirás un código de recuperación, no un correo. Las cuentas son independientes.|अपना ईमेल लॉगिन आईडी की तरह इस्तेमाल करें। पासवर्ड रीसेट के लिए ईमेल की जगह कोड मिलेगा। पुराने खाते अलग रहेंगे।|Use o e-mail como ID. Você receberá um código de recuperação em vez de um e-mail. As contas ficam separadas.|Deine E-Mail ist deine Login-ID. Zurücksetzen per Code statt E-Mail. Bestehende Konten bleiben getrennt.|Votre e-mail sert d’identifiant. Récupération par code, sans e-mail. Les comptes restent séparés.|Gunakan email sebagai ID. Pemulihan memakai kode, tanpa email. Akun lama tetap terpisah.|استخدم بريدك كمعرّف. الاسترداد برمز وليس برسالة. تبقى الحسابات منفصلة.
old|Use an existing ChatGPT account|Usar una cuenta anterior de ChatGPT|पुराने ChatGPT खाते से साइन इन करें|Usar conta existente do ChatGPT|Bisheriges ChatGPT-Konto nutzen|Utiliser un compte ChatGPT existant|Gunakan akun ChatGPT lama|استخدام حساب ChatGPT سابق
back|Back to chess|Volver al juego|खेल पर वापस जाएँ|Voltar ao jogo|Zurück zum Spiel|Retour au jeu|Kembali ke catur|العودة للعبة
save|Save your recovery code|Guarda tu código|रिकवरी कोड सेव करें|Salve seu código|Code sichern|Enregistrez votre code|Simpan kode Anda|احفظ رمز الاسترداد
recoveryNote|Keep this one-time code somewhere private. It’s shown only now and is the only way to reset your password.|Guarda este código de un solo uso en privado. Solo se muestra ahora y es la única forma de restablecer tu contraseña.|यह कोड केवल अभी दिखेगा। इसे सुरक्षित रखें। पासवर्ड रीसेट करने का यही एक तरीका है।|Guarde em segredo. Este código aparece só agora e é a única forma de recuperar a senha.|Sicher aufbewahren. Nur dieser einmal angezeigte Code kann dein Passwort zurücksetzen.|Gardez ce code privé. Il ne s’affiche qu’une fois et lui seul permet de réinitialiser le mot de passe.|Simpan secara pribadi. Kode ini hanya muncul sekali dan diperlukan untuk memulihkan sandi.|احفظه بمكان خاص. يظهر مرة واحدة وهو الوسيلة الوحيدة لاستعادة كلمة المرور.
resetHelp|Use your saved code. Resetting signs out all other devices.|Usa tu código. Se cerrarán las demás sesiones.|सेव किया हुआ कोड डालें। बाकी डिवाइस साइन आउट होंगे।|Use seu código. As outras sessões serão encerradas.|Gib deinen Code ein. Andere Geräte werden abgemeldet.|Utilisez votre code. Les autres appareils seront déconnectés.|Gunakan kode tersimpan. Sesi lain akan berakhir.|استخدم الرمز المحفوظ. سيتم تسجيل الخروج من الأجهزة الأخرى.
leaving|Sign out on this device and return to guest play?|¿Volver al modo invitado en este dispositivo?|इस डिवाइस पर गेस्ट की तरह खेलना है?|Voltar ao modo visitante neste dispositivo?|Auf diesem Gerät als Gast weiterspielen?|Continuer en invité sur cet appareil ?|Kembali sebagai tamu di perangkat ini?|العودة للعب كضيف على هذا الجهاز؟
length|Use 15–128 characters.|Usa 15–128 caracteres.|15–128 अक्षर रखें।|Use 15–128 caracteres.|15–128 Zeichen verwenden.|Utilisez 15 à 128 caractères.|Gunakan 15–128 karakter.|استخدم 15–128 حرفًا.
invalid|Email or password is incorrect.|Correo o contraseña incorrectos.|ईमेल या पासवर्ड गलत है।|E-mail ou senha incorretos.|E-Mail oder Passwort falsch.|E-mail ou mot de passe incorrect.|Email atau sandi salah.|البريد أو كلمة المرور غير صحيحة.
invalidCode|Check your email address and recovery code.|Verifica el correo y el código.|ईमेल और रिकवरी कोड जाँचें।|Verifique o e-mail e o código.|E-Mail und Code prüfen.|Vérifiez l’adresse et le code.|Periksa email dan kode.|تحقق من البريد والرمز.
mismatch|Passwords don’t match.|Las contraseñas no coinciden.|पासवर्ड मेल नहीं खाते।|As senhas não coincidem.|Passwörter stimmen nicht überein.|Mots de passe différents.|Sandi tidak cocok.|كلمتا المرور غير متطابقتين.
duplicate|Unable to create this account. Try signing in or resetting your password.|Prueba a iniciar sesión o restablecer tu contraseña.|साइन इन या पासवर्ड रीसेट करके देखें।|Tente entrar ou redefinir sua senha.|Anmelden oder Passwort zurücksetzen.|Essayez de vous connecter ou de réinitialiser le mot de passe.|Coba masuk atau atur ulang sandi.|جرّب تسجيل الدخول أو إعادة ضبط كلمة المرور.
rate|Too many attempts. Try again in 10 minutes.|Espera 10 minutos.|10 मिनट बाद फिर कोशिश करें।|Aguarde 10 minutos.|Bitte 10 Minuten warten.|Réessayez dans 10 minutes.|Coba lagi dalam 10 menit.|حاول بعد 10 دقائق.
network|Can’t reach the game server. Try again.|No se puede conectar. Inténtalo de nuevo.|सर्वर से संपर्क नहीं हुआ। फिर कोशिश करें।|Erro de conexão. Tente novamente.|Verbindungsfehler. Bitte erneut versuchen.|Connexion impossible. Réessayez.|Gagal terhubung. Coba lagi.|تعذر الاتصال. حاول مجددًا.
continue|Continue to chess|Jugar|खेल शुरू करें|Jogar|Zum Spiel|Jouer|Main|العب
copy|Copy code|Copiar código|कोड कॉपी करें|Copiar código|Code kopieren|Copier le code|Salin kode|نسخ الرمز
manual|Select and copy the code manually.|Copia el código manualmente.|कोड खुद कॉपी करें।|Copie manualmente.|Code manuell kopieren.|Copiez le code manuellement.|Salin kode secara manual.|انسخ الرمز يدويًا.
show|Show password|Ver contraseña|पासवर्ड दिखाएँ|Mostrar senha|Anzeigen|Afficher|Tampilkan|إظهار كلمة المرور
hide|Hide password|Ocultar contraseña|पासवर्ड छिपाएँ|Ocultar senha|Verbergen|Masquer|Sembunyikan|إخفاء كلمة المرور
malformed|Check your email address.|Revisa tu correo.|ईमेल जाँचें।|Confira seu e-mail.|E-Mail prüfen.|Vérifiez votre e-mail.|Periksa email.|تحقق من البريد.
cookies|Enable cookies and sign in again.|Activa las cookies e inicia sesión.|कुकी चालू करके साइन इन करें।|Ative os cookies e entre.|Cookies aktivieren und anmelden.|Activez les cookies et reconnectez-vous.|Aktifkan cookie lalu masuk.|فعّل ملفات الارتباط وسجل الدخول.
wait|Please wait…|Espera…|कृपया रुकें…|Aguarde…|Bitte warten…|Patientez…|Tunggu…|انتظر…
`;
for (const line of values.trim().split("\n")) {
  const [key, ...row] = line.split("|");
  if (row.length !== codes.length) throw Error(key);
  phrases.set(key, row);
}
export const message = (key, lang) =>
  phrases.get(key)?.[codes.indexOf(lang)] ?? key;
