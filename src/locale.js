import { origin } from "./frontend";
import { service } from "./hosts";
import { view, portal, standalone } from "./surface";
import { activity, allowed } from "./metrics";
import { rows, pathFor, codes, entry } from "./catalog.js";
export const { lang, index: pageIndex } = view;
const translations = rows(`
Player dashboard|Panel del jugador|खिलाड़ी डैशबोर्ड|Painel do jogador|Spielerprofil|Tableau de bord|Dasbor pemain|لوحة اللاعب
Set username|Elegir nombre|यूज़रनेम चुनें|Escolher nome|Namen wählen|Choisir un pseudo|Pilih nama|اختر اسمًا
Username|Usuario|यूज़रनेम|Usuário|Benutzername|Pseudo|Nama pengguna|اسم المستخدم
Edit|Editar|बदलें|Editar|Ändern|Modifier|Edit|تعديل
Save|Guardar|सेव करें|Salvar|Speichern|Enregistrer|Simpan|حفظ
Public name · Start with A–Z, use 3–20 letters, digits or _.|Nombre público · Empieza con A–Z, usa 3–20 letras, dígitos o _.|सार्वजनिक नाम · A–Z से शुरू करें, 3–20 अक्षर, अंक या _ इस्तेमाल करें।|Nome público · Comece com A–Z, use 3–20 letras, números ou _.|Öffentlicher Name · 3–20 Zeichen (A–Z, 0–9, _), zuerst ein Buchstabe.|Pseudo public · 3 à 20 caractères (A–Z, 0–9, _), une lettre au début.|Nama publik · Mulai dengan A–Z, gunakan 3–20 huruf, angka atau _.|اسم علني يبدأ بحرف لاتيني ويتكون من 3–20 حرفًا أو رقمًا أو _.
Username taken.|Nombre en uso.|यह नाम लिया जा चुका है।|Nome em uso.|Name vergeben.|Pseudo déjà pris.|Nama sudah dipakai.|الاسم مستخدم.
Choose another username.|Elige otro nombre.|दूसरा नाम चुनें।|Escolha outro nome.|Anderen Namen wählen.|Choisis un autre pseudo.|Pilih nama lain.|اختر اسمًا آخر.
Overview|Resumen|सारांश|Resumo|Übersicht|Aperçu|Ringkasan|نظرة عامة
Friends|Amigos|दोस्त|Amigos|Freunde|Amis|Teman|الأصدقاء
History|Historial|इतिहास|Histórico|Verlauf|Historique|Riwayat|السجل
Solved|Resueltos|हल किए|Resolvidos|Gelöst|Résolus|Terpecahkan|تم حلها
Bot wins|Victorias vs IA|बॉट से जीत|Vitórias contra IA|Siege gegen KI|Victoires contre IA|Menang vs bot|فوز على الحاسوب
Friend’s username|Usuario del amigo|दोस्त का यूज़रनेम|Nome do amigo|Name des Freundes|Pseudo de l’ami|Nama teman|اسم الصديق
Add friend|Añadir|दोस्त जोड़ें|Adicionar|Hinzufügen|Ajouter|Tambah|إضافة صديق
Refresh|Actualizar|रीफ़्रेश|Atualizar|Aktualisieren|Actualiser|Segarkan|تحديث
Add friends by their exact username.|Añade amigos por su nombre de usuario exacto.|दोस्त जोड़ने के लिए पूरा यूज़रनेम लिखें।|Use o nome de usuário exato.|Gib den genauen Benutzernamen ein.|Entre le pseudo exact de ton ami.|Masukkan nama pengguna yang tepat.|أدخل اسم المستخدم الكامل لإضافة صديق.
Requests|Solicitudes|अनुरोध|Solicitações|Anfragen|Demandes|Permintaan|الطلبات
Sent|Enviadas|भेजे गए|Enviadas|Gesendet|Envoyées|Terkirim|المرسلة
Blocked|Bloqueados|ब्लॉक किए|Bloqueados|Blockiert|Bloqués|Diblokir|المحظورون
Request sent|Solicitud enviada|अनुरोध भेजा गया|Pedido enviado|Anfrage gesendet|Demande envoyée|Permintaan dikirim|تم إرسال الطلب
Check the username or try later.|Verifica el usuario o inténtalo después.|यूज़रनेम जाँचें या बाद में कोशिश करें।|Confira o nome ou tente mais tarde.|Namen prüfen oder später versuchen.|Vérifie le pseudo ou réessaie plus tard.|Periksa nama atau coba lagi nanti.|تحقق من الاسم أو حاول لاحقًا.
Try again later.|Inténtalo después.|बाद में कोशिश करें।|Tente mais tarde.|Später versuchen.|Réessaie plus tard.|Coba lagi nanti.|حاول لاحقًا.
Request unavailable.|Solicitud no disponible.|अनुरोध उपलब्ध नहीं है।|Pedido indisponível.|Anfrage nicht verfügbar.|Demande indisponible.|Permintaan tidak tersedia.|الطلب غير متاح.
Accept|Aceptar|स्वीकारें|Aceitar|Annehmen|Accepter|Terima|قبول
Challenge|Retar|चुनौती दें|Desafiar|Fordern|Défier|Tantang|تحدَّ
Waiting for|Esperando a|इंतज़ार है|Aguardando|Warte auf|En attente de|Menunggu|في انتظار
Manage|Gestionar|प्रबंधित करें|Gerenciar|Verwalten|Gérer|Kelola|إدارة
Remove friend|Eliminar amigo|दोस्त हटाएँ|Remover amigo|Freund entfernen|Retirer des amis|Hapus teman|إزالة صديق
Block|Bloquear|ब्लॉक करें|Bloquear|Blockieren|Bloquer|Blokir|حظر
Unblock|Desbloquear|अनब्लॉक करें|Desbloquear|Freigeben|Débloquer|Buka blokir|إلغاء الحظر
Analytics settings|Ajustes de analítica|एनालिटिक्स सेटिंग्स|Configurações de análise|Analyse-Einstellungen|Paramètres des statistiques|Pengaturan analitik|إعدادات التحليلات
Optional analytics|Analítica opcional|वैकल्पिक एनालिटिक्स|Análise opcional|Optionale Statistik|Statistiques facultatives|Analitik opsional|تحليلات اختيارية
Count page views, referral sources, games, time played and return visits?|¿Contar páginas vistas, fuentes de tráfico, partidas, tiempo de juego y visitas recurrentes?|क्या हम पेज व्यू, ट्रैफ़िक स्रोत, खेल, खेलने का समय और दोबारा आने की गिनती करें?|Contar visualizações, origens de tráfego, partidas, tempo de jogo e retornos?|Seitenaufrufe, Quellen, Partien, Spielzeit und erneute Besuche zählen?|Compter les pages vues, les sources, les parties, le temps de jeu et les retours ?|Hitung tayangan halaman, sumber kunjungan, permainan, waktu bermain dan kunjungan kembali?|هل تسمح بإحصاء مشاهدات الصفحات ومصادر الزيارات والمباريات ووقت اللعب والزيارات المتكررة؟
Includes Google Tag Manager.|Incluye Google Tag Manager.|इसमें Google Tag Manager शामिल है।|Inclui o Google Tag Manager.|Mit Google Tag Manager.|Avec Google Tag Manager.|Termasuk Google Tag Manager.|يشمل Google Tag Manager.
Allow|Permitir|अनुमति दें|Permitir|Erlauben|Autoriser|Izinkan|سماح
Decline|Rechazar|मना करें|Recusar|Ablehnen|Refuser|Tolak|رفض
Live|En vivo|लाइव|Ao vivo|Live|En direct|Langsung|مباشر
Offline|Sin conexión|ऑफ़लाइन|Sem conexão|Offline|Hors ligne|Luring|غير متصل
Sending move…|Enviando jugada…|चाल भेज रहे हैं…|Enviando lance…|Zug wird gesendet…|Envoi du coup…|Mengirim langkah…|جارٍ إرسال النقلة…
Checking move…|Verificando jugada…|चाल जाँच रहे हैं…|Verificando lance…|Zug wird geprüft…|Vérification du coup…|Memeriksa langkah…|جارٍ التحقق من النقلة…
Reconnecting…|Reconectando…|फिर जुड़ रहे हैं…|Reconectando…|Verbinde erneut…|Reconnexion…|Menyambung ulang…|جارٍ إعادة الاتصال…
Syncing game…|Sincronizando partida…|खेल सिंक हो रहा है…|Sincronizando partida…|Partie wird geladen…|Synchronisation…|Menyinkronkan permainan…|جارٍ مزامنة المباراة…
Move confirmed|Jugada confirmada|चाल दर्ज हुई|Lance confirmado|Zug bestätigt|Coup confirmé|Langkah dikonfirmasi|تم تأكيد النقلة
Move not played|Jugada no realizada|चाल दर्ज नहीं हुई|Lance não realizado|Zug nicht ausgeführt|Coup non joué|Langkah tidak dimainkan|لم تُلعب النقلة
Time expired|Tiempo agotado|समय खत्म|Tempo esgotado|Zeit abgelaufen|Temps écoulé|Waktu habis|انتهى الوقت
Resignation|Abandono|हार मानी|Desistência|Aufgabe|Abandon|Menyerah|استسلام
Agreement|Tablas acordadas|सहमति से ड्रॉ|Empate acordado|Remis vereinbart|Nulle convenue|Remis disepakati|تعادل بالاتفاق
Stalemate|Ahogado|गतिरोध|Afogamento|Patt|Pat|Pat|ردب
Insufficient material|Material insuficiente|मोहरों की कमी|Material insuficiente|Zu wenig Material|Matériel insuffisant|Materi tidak cukup|قطع غير كافية
50-move rule|Regla de 50 jugadas|50 चालों का नियम|Regra dos 50 lances|50-Züge-Regel|Règle des 50 coups|Aturan 50 langkah|قاعدة الخمسين نقلة
Repetition|Repetición|स्थिति दोहराई गई|Repetição|Wiederholung|Répétition|Pengulangan|تكرار الوضعية
Premove|Premovimiento|पहले से चाल तय करें|Pré-lance|Vorauszug|Coup anticipé|Pralangkah|نقلة مسبقة
Premove cancelled|Premovimiento cancelado|तय चाल रद्द हुई|Pré-lance cancelado|Vorauszug verworfen|Coup anticipé annulé|Pralangkah dibatalkan|أُلغيت النقلة المسبقة
Queue one move during your opponent’s turn.|Prepara una jugada durante el turno rival.|प्रतिद्वंद्वी की बारी में अपनी अगली चाल चुनें।|Prepare um lance na vez do adversário.|Während des gegnerischen Zugs einen Zug vormerken.|Préparez un coup pendant le tour adverse.|Siapkan satu langkah saat giliran lawan.|حضّر نقلة واحدة أثناء دور خصمك.
Cancel|Cancelar|रद्द करें|Cancelar|Abbrechen|Annuler|Batal|إلغاء
Move practice|Practicar jugadas|चाल का अभ्यास|Praticar lances|Zugtraining|Entraînement|Latihan langkah|تدريب النقلات
Find a better move|Busca una jugada mejor|बेहतर चाल खोजें|Encontre um lance melhor|Finde einen besseren Zug|Trouvez un meilleur coup|Cari langkah lebih baik|ابحث عن نقلة أفضل
Original|Original|पहली चाल|Original|Gespielt|Coup initial|Semula|الأصلية
Your retry|Tu intento|नई चाल|Nova tentativa|Dein Versuch|Votre essai|Percobaanmu|محاولتك
Same move|Misma jugada|वही चाल|Mesmo lance|Gleicher Zug|Même coup|Langkah sama|نفس النقلة
Engine choice|Elección del motor|इंजन की पसंद|Escolha do motor|Engine-Zug|Choix du moteur|Pilihan mesin|اختيار المحرك
Improved|Has mejorado|बेहतर चाल|Melhorou|Verbessert|Mieux joué|Lebih baik|أفضل
Similar result|Resultado similar|लगभग समान|Resultado similar|Ähnliches Ergebnis|Résultat similaire|Hasil serupa|نتيجة مشابهة
Stockfish estimate for your side|Estimación de Stockfish para tu bando|आपके पक्ष के लिए Stockfish का अनुमान|Avaliação do Stockfish para seu lado|Stockfish aus deiner Sicht|Estimation Stockfish pour votre camp|Evaluasi Stockfish dari sisimu|تقييم ستوكفيش من جانبك
Next position|Siguiente posición|अगली स्थिति|Próxima posição|Nächste Stellung|Position suivante|Posisi berikutnya|الوضعية التالية
Analysis interrupted|Análisis interrumpido|विश्लेषण रुक गया|Análise interrompida|Analyse unterbrochen|Analyse interrompue|Analisis terhenti|توقف التحليل
Play|Jugar|खेलें|Jogar|Spielen|Jouer|Main|العب
Puzzles|Problemas|पहेलियाँ|Problemas|Aufgaben|Problèmes|Teka-teki|ألغاز
Online|En línea|ऑनलाइन|Online|Online|En ligne|Online|مباشر
Rankings|Ranking|रैंकिंग|Ranking|Rangliste|Classement|Peringkat|الترتيب
Guest|Invitado|अतिथि|Visitante|Gast|Invité|Tamu|ضيف
Account|Cuenta|खाता|Conta|Konto|Compte|Akun|الحساب
New game|Nueva partida|नया खेल|Nova partida|Neue Partie|Nouvelle partie|Gim baru|مباراة جديدة
Computer|Computadora|कंप्यूटर|Computador|Computer|Ordinateur|Komputer|الكمبيوتر
Pass & play|Por turnos|बारी-बारी|Revezar|Zu zweit|À deux|Bergiliran|بالتناوب
Difficulty|Dificultad|कठिनाई|Dificuldade|Spielstärke|Difficulté|Kesulitan|الصعوبة
Play as|Jugar con|रंग चुनें|Jogar com|Farbe|Couleur|Pilih warna|اختر اللون
White|Blancas|सफ़ेद|Brancas|Weiß|Blancs|Putih|أبيض
Black|Negras|काले|Pretas|Schwarz|Noirs|Hitam|أسود
Random|Al azar|कोई भी|Aleatório|Zufall|Aléatoire|Acak|عشوائي
First steps|Primeros pasos|पहला कदम|Primeiros passos|Erste Schritte|Premiers pas|Langkah awal|الخطوات الأولى
Beginner|Principiante|शुरुआती|Iniciante|Anfänger|Débutant|Pemula|مبتدئ
Intermediate|Intermedio|मध्यम|Intermediário|Mittel|Intermédiaire|Menengah|متوسط
Advanced|Avanzado|उन्नत|Avançado|Fortgeschritten|Avancé|Lanjutan|متقدم
Expert|Experto|विशेषज्ञ|Especialista|Experte|Expert|Ahli|خبير
Master|Maestro|मास्टर|Mestre|Meister|Maître|Master|أستاذ
Level|Nivel|स्तर|Nível|Stufe|Niveau|Level|المستوى
Start game|Empezar|खेल शुरू करें|Iniciar partida|Partie starten|Commencer|Mulai|ابدأ اللعب
Play online|Jugar en línea|ऑनलाइन खेलें|Jogar online|Online spielen|Jouer en ligne|Main online|العب عبر الإنترنت
You|Tú|आप|Você|Du|Vous|Anda|أنت
Flip|Girar|पलटें|Virar|Drehen|Retourner|Balik|اقلب
Undo|Deshacer|वापस|Desfazer|Zurück|Annuler|Urungkan|تراجع
Hint|Pista|संकेत|Dica|Tipp|Indice|Petunjuk|تلميح
Style|Estilo|स्टाइल|Estilo|Stil|Style|Gaya|النمط
Moves|Jugadas|चालें|Lances|Züge|Coups|Langkah|النقلات
Daily challenge|Reto diario|आज की चुनौती|Desafio diário|Tagesaufgabe|Défi du jour|Tantangan harian|تحدي اليوم
Daily Five|Cinco al día|रोज़ पाँच|Cinco por dia|Tägliche fünf|Cinq par jour|Lima harian|خمسة يوميًا
solved|resueltos|हल हुए|resolvidos|gelöst|résolus|selesai|محلولة
Endless|Sin fin|अनंत|Sem fim|Endlos|Infini|Tanpa akhir|بلا نهاية
Mate in 2|Mate en 2|दो चाल में मात|Mate em 2|Matt in 2|Mat en 2|Mat dalam 2|مات في نقلتين
Mate in one|Mate en una|एक चाल में मात|Mate em um|Matt in 1|Mat en un|Mat satu langkah|مات في نقلة
Show hint|Mostrar pista|संकेत दिखाएँ|Mostrar dica|Tipp zeigen|Voir un indice|Lihat petunjuk|أظهر تلميحًا
Continue|Continuar|आगे बढ़ें|Continuar|Weiter|Continuer|Lanjut|متابعة
Your move|Tu turno|आपकी चाल|Sua vez|Du bist am Zug|À vous|Giliran Anda|دورك
To move|Turno|चाल|A jogar|Am Zug|Au trait|Giliran|الدور
to move|al turno|की चाल|a jogar|am Zug|au trait|melangkah|يلعب
Thinking…|Pensando…|सोच रहा है…|Pensando…|Denkt nach…|Réflexion…|Berpikir…|يفكر…
Check|Jaque|शह|Xeque|Schach|Échec|Skak|كش
White wins|Ganan las blancas|सफ़ेद जीता|Brancas vencem|Weiß gewinnt|Les blancs gagnent|Putih menang|فاز الأبيض
Black wins|Ganan las negras|काला जीता|Pretas vencem|Schwarz gewinnt|Les noirs gagnent|Hitam menang|فاز الأسود
Next puzzle|Siguiente problema|अगली पहेली|Próximo problema|Nächste Aufgabe|Problème suivant|Teka-teki berikutnya|اللغز التالي
View board|Ver tablero|बोर्ड देखें|Ver tabuleiro|Brett anzeigen|Voir l’échiquier|Lihat papan|عرض الرقعة
Play again|Jugar de nuevo|फिर खेलें|Jogar de novo|Noch mal spielen|Rejouer|Main lagi|العب مجددًا
Good luck!|¡Buena suerte!|शुभकामनाएँ!|Boa sorte!|Viel Glück!|Bonne chance !|Semoga berhasil!|بالتوفيق!
Nice move!|¡Buena jugada!|बढ़िया चाल!|Boa jogada!|Guter Zug!|Bien joué !|Langkah bagus!|نقلة رائعة!
Good game!|¡Buena partida!|बढ़िया खेल!|Bom jogo!|Gute Partie!|Belle partie !|Permainan bagus!|مباراة رائعة!
New messages|Mensajes nuevos|नए संदेश|Novas mensagens|Neue Nachrichten|Nouveaux messages|Pesan baru|رسائل جديدة
Message|Mensaje|संदेश|Mensagem|Nachricht|Message|Pesan|رسالة
Checkmate!|¡Jaque mate!|शह और मात!|Xeque-mate!|Schachmatt!|Échec et mat !|Skakmat!|كش مات!
Look at|Mira|देखें|Veja|Sieh dir an|Regardez|Lihat|انظر إلى
Try again|Reintentar|फिर से प्रयास करें|Tentar de novo|Erneut versuchen|Réessayer|Coba lagi|حاول مجددًا
Opponent|Rival|प्रतिद्वंद्वी|Adversário|Gegner|Adversaire|Lawan|الخصم
Casual|Amistosa|सामान्य|Casual|Ungewertet|Amicale|Santai|ودية
Rated|Puntuada|रेटेड|Valendo pontos|Gewertet|Classée|Berperingkat|مصنفة
Find opponent|Buscar rival|खिलाड़ी खोजें|Buscar adversário|Gegner suchen|Trouver un adversaire|Cari lawan|ابحث عن خصم
Invite a friend|Invitar a un amigo|दोस्त को बुलाएँ|Convidar amigo|Freund einladen|Inviter un ami|Undang teman|ادعُ صديقًا
Copy invite link|Copiar invitación|लिंक कॉपी करें|Copiar convite|Link kopieren|Copier le lien|Salin undangan|انسخ الدعوة
Join game|Unirme|खेल में जुड़ें|Entrar na partida|Beitreten|Rejoindre|Bergabung|انضم
World rankings|Ranking mundial|विश्व रैंकिंग|Ranking mundial|Weltrangliste|Classement mondial|Peringkat dunia|الترتيب العالمي
Worldwide matchmaking|Partidas mundiales|दुनिया भर में खेलें|Partidas mundiais|Weltweit spielen|Jeu mondial|Laga global|اللعب العالمي
Cancel search|Cancelar búsqueda|खोज रोकें|Cancelar busca|Suche beenden|Annuler la recherche|Batalkan|إلغاء البحث
Draw offer|Oferta de tablas|ड्रॉ का प्रस्ताव|Proposta de empate|Remisangebot|Proposition de nulle|Tawaran remis|عرض تعادل
Your opponent offers a draw.|Tu rival ofrece tablas.|आपके प्रतिद्वंद्वी ने ड्रॉ का प्रस्ताव दिया है।|Seu adversário propõe empate.|Dein Gegner bietet Remis an.|Votre adversaire propose la nulle.|Lawan menawarkan remis.|يعرض خصمك التعادل.
Draw declined|Tablas rechazadas|ड्रॉ अस्वीकार हुआ|Empate recusado|Remis abgelehnt|Nulle refusée|Remis ditolak|رُفض التعادل
No moves yet|Aún no hay jugadas|अभी कोई चाल नहीं|Nenhum lance ainda|Noch keine Züge|Aucun coup joué|Belum ada langkah|لا توجد نقلات بعد
Offer draw|Ofrecer tablas|ड्रॉ का प्रस्ताव|Oferecer empate|Remis anbieten|Proposer la nulle|Tawarkan remis|اعرض التعادل
Accept draw|Aceptar tablas|ड्रॉ स्वीकारें|Aceitar empate|Remis annehmen|Accepter la nulle|Terima remis|اقبل التعادل
Resign|Abandonar|हार मानें|Desistir|Aufgeben|Abandonner|Menyerah|استسلم
Opponent’s move|Turno rival|प्रतिद्वंद्वी की चाल|Vez do adversário|Gegner am Zug|À l’adversaire|Giliran lawan|دور الخصم
Draw|Tablas|ड्रॉ|Empate|Remis|Nulle|Remis|تعادل
You won|Ganaste|आप जीते|Você venceu|Gewonnen|Victoire|Anda menang|فزت
You lost|Perdiste|आप हारे|Você perdeu|Verloren|Défaite|Anda kalah|خسرت
Chat|Chat|चैट|Chat|Chat|Discussion|Obrolan|الدردشة
Mute|Silenciar|म्यूट|Silenciar|Stumm|Masquer|Bisukan|كتم
Unmute|Activar|अनम्यूट|Ativar|Einblenden|Afficher|Aktifkan|إلغاء الكتم
Report|Denunciar|रिपोर्ट|Denunciar|Melden|Signaler|Laporkan|إبلاغ
Reported|Denunciado|रिपोर्ट किया|Denunciado|Gemeldet|Signalé|Dilaporkan|تم الإبلاغ
Send|Enviar|भेजें|Enviar|Senden|Envoyer|Kirim|إرسال
Keep personal details private.|No compartas datos personales.|निजी जानकारी साझा न करें।|Não compartilhe dados pessoais.|Keine persönlichen Daten teilen.|Gardez vos informations privées.|Jaga kerahasiaan data pribadi.|لا تشارك معلوماتك الشخصية.
Email|Correo|ईमेल|E-mail|E-Mail|E-mail|Email|البريد الإلكتروني
Create account|Crear cuenta|खाता बनाएँ|Criar conta|Konto erstellen|Créer un compte|Buat akun|إنشاء حساب
Existing account|Cuenta existente|पुराना खाता|Conta existente|Bestehendes Konto|Compte existant|Akun lama|حساب موجود
Sign in|Iniciar sesión|साइन इन करें|Entrar|Anmelden|Se connecter|Masuk|تسجيل الدخول
Sign out|Cerrar sesión|साइन आउट|Sair|Abmelden|Se déconnecter|Keluar|تسجيل الخروج
Appearance|Apariencia|दिखावट|Aparência|Darstellung|Apparence|Tampilan|المظهر
Board|Tablero|बोर्ड|Tabuleiro|Brett|Plateau|Papan|الرقعة
Pieces|Piezas|मोहरें|Peças|Figuren|Pièces|Bidak|القطع
Layout|Diseño|लेआउट|Layout|Layout|Disposition|Tata letak|التخطيط
Tilt|Ángulo|झुकाव|Ângulo|Neigung|Inclinaison|Kemiringan|الميل
Start challenge|Empezar reto|चुनौती शुरू करें|Iniciar desafio|Duell starten|Lancer le défi|Mulai tantangan|ابدأ التحدي
Share|Compartir|साझा करें|Compartilhar|Teilen|Partager|Bagikan|مشاركة
Copy link|Copiar enlace|लिंक कॉपी करें|Copiar link|Link kopieren|Copier le lien|Salin tautan|نسخ الرابط
Copied!|¡Copiado!|कॉपी हो गया!|Copiado!|Kopiert!|Copié !|Disalin!|تم النسخ!
Rematch|Revancha|फिर से खेलें|Revanche|Revanche|Revanche|Main lagi|إعادة
New challenge|Nuevo reto|नई चुनौती|Novo desafio|Neues Duell|Nouveau défi|Tantangan baru|تحدٍ جديد
Download story|Descargar historia|स्टोरी डाउनलोड करें|Baixar story|Story speichern|Télécharger la story|Unduh cerita|تحميل القصة
Streak|Racha|लगातार दिन|Sequência|Serie|Série|Runtun|أيام متتالية
Target|Objetivo|लक्ष्य|Meta|Ziel|Objectif|Target|الهدف
First tries|Al primer intento|पहली कोशिश|De primeira|Ersttreffer|Du premier coup|Percobaan pertama|أول محاولة
Move a piece to begin.|Mueve una pieza para empezar.|शुरू करने के लिए चाल चलें।|Mova uma peça para começar.|Ziehe eine Figur zum Start.|Déplacez une pièce pour commencer.|Gerakkan bidak untuk memulai.|حرّك قطعة للبدء.
Game review|Análisis|खेल विश्लेषण|Análise|Partieanalyse|Analyse|Analisis|تحليل المباراة
Analyze game|Analizar partida|विश्लेषण करें|Analisar partida|Partie analysieren|Analyser la partie|Analisis laga|حلل المباراة
Back to game|Volver a la partida|खेल पर लौटें|Voltar à partida|Zurück zur Partie|Revenir au jeu|Kembali bermain|العودة للعب
Rematch|Revancha|फिर खेलें|Revanche|Revanche|Revanche|Tanding ulang|إعادة المباراة
Rematch sent|Revancha enviada|अनुरोध भेजा|Revanche enviada|Anfrage gesendet|Demande envoyée|Permintaan terkirim|تم إرسال الطلب
Rematch offered|¿Otra partida?|दोबारा खेलने का अनुरोध|Jogar de novo?|Noch eine Partie?|Une revanche ?|Main lagi?|طلب إعادة المباراة
Accept rematch|Aceptar revancha|स्वीकार करें|Aceitar revanche|Annehmen|Accepter|Terima|قبول
Rematch closed|Solicitud cerrada|अनुरोध बंद हुआ|Pedido encerrado|Anfrage beendet|Demande fermée|Permintaan ditutup|انتهى الطلب
Switch sides|Cambiar colores|रंग बदलेंगे|Trocar cores|Farbwechsel|Couleurs inversées|Tukar warna|تبديل الألوان
Play another|Otra partida|फिर से खेलें|Jogar outra|Neue Partie|Rejouer|Main lagi|العب مجددًا
Local player|Jugador local|स्थानीय खिलाड़ी|Jogador local|Lokal|Joueur local|Pemain lokal|لاعب محلي
Checkmate|Jaque mate|शह और मात|Xeque-mate|Schachmatt|Échec et mat|Skakmat|كش مات
Finding a player…|Buscando rival…|खिलाड़ी खोज रहे हैं…|Buscando adversário…|Gegnersuche…|Recherche en cours…|Mencari lawan…|جارٍ البحث…
Looking for a player|Buscando rival|खिलाड़ी की तलाश|Buscando adversário|Gegnersuche|Recherche en cours|Mencari lawan|البحث عن خصم
Chess invitation|Invitación|शतरंज का निमंत्रण|Convite|Einladung|Invitation|Undangan|دعوة شطرنج
Back to matchmaking|Volver|वापस जाएँ|Voltar|Zurück|Retour|Kembali|رجوع
Draw offered|Tablas ofrecidas|ड्रॉ का प्रस्ताव भेजा|Empate proposto|Remis angeboten|Nulle proposée|Remis ditawarkan|تم عرض التعادل
Clocks run while you are away.|El reloj sigue si te vas.|आपके जाने पर भी घड़ी चलती रहेगी।|O relógio continua se você sair.|Die Uhr läuft weiter, wenn du gehst.|La pendule continue en votre absence.|Jam tetap berjalan saat Anda pergi.|الساعة تستمر أثناء غيابك.
Share the link and keep this tab open.|Comparte el enlace y mantén abierta esta pestaña.|लिंक साझा करें और यह टैब खुला रखें।|Compartilhe o link e mantenha esta aba aberta.|Teile den Link und lass diesen Tab offen.|Partagez le lien et gardez cet onglet ouvert.|Bagikan tautan dan biarkan tab terbuka.|شارك الرابط وأبقِ الصفحة مفتوحة.
The clock starts when you join.|El reloj empieza al unirte.|जुड़ते ही घड़ी शुरू होगी।|O relógio começa quando você entrar.|Die Uhr startet beim Beitritt.|La pendule démarre dès votre arrivée.|Jam mulai saat Anda bergabung.|تبدأ الساعة عند الانضمام.
Last 20 messages saved. Reports go to review.|Se guardan los últimos 20 mensajes. Las denuncias pasan a revisión.|आखिरी 20 संदेश सेव होंगे। रिपोर्ट समीक्षा के लिए जाएगी।|As últimas 20 mensagens ficam salvas. Denúncias vão para análise.|Die letzten 20 Nachrichten werden gespeichert. Meldungen werden zur Prüfung eingereicht.|Les 20 derniers messages sont conservés. Les signalements sont soumis à examen.|20 pesan terakhir disimpan. Laporan dikirim untuk ditinjau.|تُحفظ آخر 20 رسالة وتُرسل البلاغات للمراجعة.
3D table|Mesa 3D|3D बोर्ड|Mesa 3D|3D-Brett|Plateau 3D|Papan 3D|لوح ثلاثي الأبعاد
2D board|Tablero 2D|2D बोर्ड|Tabuleiro 2D|2D-Brett|Plateau 2D|Papan 2D|لوح مسطح
Show coordinates|Mostrar coordenadas|निर्देशांक दिखाएँ|Mostrar coordenadas|Koordinaten anzeigen|Afficher les coordonnées|Tampilkan koordinat|عرض الإحداثيات
Highlight legal moves|Mostrar movimientos legales|वैध चालें दिखाएँ|Mostrar lances legais|Legale Züge zeigen|Afficher les coups légaux|Tampilkan langkah sah|عرض النقلات القانونية
Animate moves|Animar jugadas|चाल का एनीमेशन|Animar lances|Züge animieren|Animer les coups|Animasi langkah|تحريك القطع
Done|Listo|हो गया|Pronto|Fertig|Terminé|Selesai|تم
Online history|Historial en línea|ऑनलाइन इतिहास|Histórico online|Online-Verlauf|Historique en ligne|Riwayat online|سجل المباريات
Finished on this device|Partidas en este dispositivo|इस डिवाइस पर खेले गए खेल|Partidas neste dispositivo|Auf diesem Gerät|Sur cet appareil|Di perangkat ini|المباريات على الجهاز
3D requires WebGL 2. Playing in 2D · Dismiss|3D requiere WebGL 2. Jugando en 2D · Cerrar|3D के लिए WebGL 2 चाहिए। 2D चालू है · बंद करें|3D requer WebGL 2. Em 2D · Fechar|3D benötigt WebGL 2. 2D aktiv · Schließen|La 3D nécessite WebGL 2. Mode 2D · Fermer|3D perlu WebGL 2. Mode 2D · Tutup|العرض ثلاثي الأبعاد يتطلب WebGL 2. الوضع المسطح مفعّل · إغلاق
`);
const dictionary = new Map(
  translations.map((row) => [row[0], row[codes.indexOf(lang)]]),
);
export const t = (key) => dictionary.get(key) ?? key;
export const local = (i) => pathFor(lang, i);
export const name = (i) => entry(lang, i).name;
export const detail = (i) => entry(lang, i).description;
export const liveSite = import.meta.env.PORTAL ? "" : service;
export const remote = !standalone && location.origin === origin;
export const shareBase =
  location.hostname === "localhost" ||
  location.hostname === "127.0.0.1" ||
  location.hostname.endsWith(".test")
    ? location.origin
    : origin;

// No account identifiers, game codes, scores or messages are included.
export function track(event, mode) {
  const kind = event.endsWith("_started")
    ? "start"
    : event.endsWith("_complete")
      ? "finish"
      : null;
  if (kind && mode) {
    if (portal) window.pvPlatform?.activity(kind, mode);
    else activity(kind, mode);
  }
  if (document.getElementById("playverse-gtm") && allowed())
    window.dataLayer?.push({ event, language: lang });
}
