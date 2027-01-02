import { siteLinks } from "./siteLinks.js";
// Each line contains one translation per language in this order.
export const languages = {
  en: "English",
  es: "Español",
  hi: "हिन्दी",
  pt: "Português",
  de: "Deutsch",
  fr: "Français",
  id: "Indonesia",
  ar: "العربية",
};
export const codes = Object.keys(languages);
export function rows(source) {
  return source
    .trim()
    .split("\n")
    .map((line) => {
      const list = line.trim().split("|");
      if (list.length !== codes.length || list.some((v) => !v))
        throw Error("Missing language in " + list[0]);
      return list;
    });
}
const names = rows(`
Free online chess|Ajedrez en línea gratis|मुफ़्त ऑनलाइन शतरंज|Xadrez online grátis|Kostenlos online Schach spielen|Échecs gratuits en ligne|Catur online gratis|شطرنج مجاني عبر الإنترنت
Play chess online|Jugar al ajedrez en línea|ऑनलाइन शतरंज खेलें|Jogar xadrez online|Online Schach spielen|Jouer aux échecs en ligne|Main catur online|العب الشطرنج عبر الإنترنت
3D chess|Ajedrez en 3D|3D शतरंज|Xadrez 3D|3D-Schach|Échecs en 3D|Catur 3D|شطرنج ثلاثي الأبعاد
Chess with friends|Ajedrez con amigos|दोस्तों के साथ शतरंज|Xadrez com amigos|Schach mit Freunden|Échecs entre amis|Catur bersama teman|الشطرنج مع الأصدقاء
Chess vs computer|Ajedrez contra la computadora|कंप्यूटर से शतरंज खेलें|Xadrez contra o computador|Schach gegen den Computer|Échecs contre l’ordinateur|Catur melawan komputer|الشطرنج ضد الكمبيوتر
Chess puzzles|Problemas de ajedrez|शतरंज की पहेलियाँ|Problemas de xadrez|Schachaufgaben|Problèmes d’échecs|Teka-teki catur|ألغاز الشطرنج
Mate in one|Mate en una jugada|एक चाल में मात|Mate em um lance|Matt in einem Zug|Mat en un coup|Mat satu langkah|مات في نقلة واحدة
Mate in two|Mate en dos jugadas|दो चालों में मात|Mate em dois lances|Matt in zwei Zügen|Mat en deux coups|Mat dua langkah|مات في نقلتين
Daily chess puzzle|Reto diario de ajedrez|रोज़ की शतरंज पहेली|Desafio diário de xadrez|Tägliches Schachrätsel|Défi quotidien d’échecs|Teka-teki catur harian|لغز الشطرنج اليومي
Two-player chess|Ajedrez para dos|दो खिलाड़ियों का शतरंज|Xadrez para dois|Schach zu zweit|Échecs à deux|Catur dua pemain|شطرنج للاعبين
Chess for beginners|Ajedrez para principiantes|शुरुआती शतरंज|Xadrez para iniciantes|Schach für Anfänger|Échecs pour débutants|Catur untuk pemula|الشطرنج للمبتدئين
Beat My Chess|Supera mi marca|मेरा स्कोर हराओ|Supere meu recorde|Schlag meinen Rekord|Bats mon score|Kalahkan skorku|تحدَّ نتيجتي
`);
const copy = rows(`
Start a game without an account. Play Stockfish, invite a friend or solve five daily chess puzzles.|Juega sin cuenta. Enfréntate a Stockfish, invita a un amigo o resuelve cinco problemas diarios.|बिना खाते के खेलें। Stockfish से मुकाबला करें, दोस्त को बुलाएँ या रोज़ पाँच पहेलियाँ हल करें।|Jogue sem conta. Enfrente o Stockfish, convide um amigo ou resolva cinco problemas diários.|Spiele ohne Konto gegen Stockfish oder Freunde und löse täglich fünf Aufgaben.|Jouez sans compte contre Stockfish ou un ami, ou résolvez cinq problèmes par jour.|Main tanpa akun. Lawan Stockfish, undang teman atau pecahkan lima teka-teki harian.|العب دون حساب ضد ستوكفيش أو صديق، أو حل خمسة ألغاز يومية.
Choose a one, five or ten minute clock. Play a casual game as a guest or sign in for rated matchmaking.|Elige 1, 5 o 10 minutos. Juega como invitado o inicia sesión para competir por puntos.|1, 5 या 10 मिनट चुनें। अतिथि के रूप में खेलें या रेटिंग के लिए साइन इन करें।|Escolha 1, 5 ou 10 minutos. Jogue como visitante ou entre para disputar pontos.|Wähle 1, 5 oder 10 Minuten. Spiele als Gast oder melde dich für gewertete Partien an.|Choisissez 1, 5 ou 10 minutes. Jouez en invité ou connectez-vous pour une partie classée.|Pilih 1, 5 atau 10 menit. Main sebagai tamu atau masuk untuk laga berperingkat.|اختر دقيقة أو خمسًا أو عشرًا. العب كضيف أو سجّل الدخول للمباريات المصنفة.
Adjust the viewing angle and piece finish in Style. Switch to the flat board at any time without losing a move.|Ajusta el ángulo y el acabado en Estilo. Cambia a 2D sin perder la posición.|स्टाइल में कोण और मोहरों का रंग बदलें। किसी भी चाल पर 2D बोर्ड पर लौटें।|Ajuste o ângulo e as peças em Estilo. Volte ao tabuleiro 2D sem perder a posição.|Passe Blickwinkel und Figuren unter Stil an. Wechsle jederzeit zur 2D-Ansicht.|Réglez l’angle et les pièces dans Style. Revenez en 2D sans perdre la position.|Atur sudut dan tampilan bidak di Gaya. Beralih ke 2D tanpa kehilangan posisi.|اضبط الزاوية ومظهر القطع من النمط. انتقل إلى العرض المسطح دون فقدان وضع القطع.
Pick a clock, create a private invitation and keep the tab open until your friend joins. No account is needed.|Elige el tiempo, crea un enlace privado y deja la pestaña abierta hasta que llegue tu amigo. No hace falta cuenta.|समय चुनें, निजी लिंक बनाएँ और दोस्त के जुड़ने तक टैब खुला रखें। खाते की ज़रूरत नहीं।|Escolha o tempo e crie um convite privado. Mantenha a aba aberta até seu amigo entrar. Não precisa de conta.|Wähle die Zeit und erstelle einen privaten Link. Lass den Tab bis zum Beitritt offen. Kein Konto nötig.|Choisissez la cadence et créez un lien privé. Gardez l’onglet ouvert jusqu’à l’arrivée de votre ami. Sans compte.|Pilih waktu dan buat tautan pribadi. Biarkan tab terbuka sampai teman bergabung. Tanpa akun.|اختر الوقت وأنشئ دعوة خاصة. أبقِ الصفحة مفتوحة حتى ينضم صديقك. لا حاجة لحساب.
Pick one of six levels and play either side against Stockfish. Use Undo to test a different reply.|Elige uno de seis niveles y tu color contra Stockfish. Usa Deshacer para probar otra respuesta.|छह स्तरों में से एक चुनें। Stockfish से सफ़ेद या काले मोहरों से खेलें और चाल वापस लेकर नया जवाब आज़माएँ।|Escolha um dos seis níveis e sua cor contra o Stockfish. Desfaça o lance para tentar outra resposta.|Wähle eine von sechs Stufen und deine Farbe gegen Stockfish. Nimm einen Zug zurück und probiere eine andere Antwort.|Choisissez parmi six niveaux et jouez avec les blancs ou les noirs contre Stockfish. Annulez un coup pour essayer une autre réponse.|Pilih satu dari enam level dan warna melawan Stockfish. Batalkan langkah untuk mencoba jawaban lain.|اختر لونك وأحد المستويات الستة ضد ستوكفيش. تراجع عن النقلة لتجربة رد آخر.
Start with a single checkmate, then try a two-move combination. Use a hint to see the starting and ending squares.|Empieza con un mate directo y prueba después una combinación de dos jugadas. La pista muestra las dos casillas.|पहले एक चाल में मात दें, फिर दो चालों का अभ्यास करें। संकेत से चाल के दोनों खाने देखें।|Comece com um mate direto e tente depois uma combinação de dois lances. A dica mostra as duas casas.|Beginne mit einem direkten Matt und versuche dann eine Kombination in zwei Zügen. Ein Tipp zeigt Start und Ziel.|Commencez par un mat direct, puis essayez une combinaison en deux coups. Un indice montre les cases de départ et d’arrivée.|Mulai dengan mat langsung lalu coba kombinasi dua langkah. Petunjuk menunjukkan petak awal dan akhir.|ابدأ بمات مباشر ثم جرّب توليفة من نقلتين. يعرض التلميح مربعي البداية والنهاية.
Find a check that leaves no escape. Can the king move, can a piece block the check, or can the attacker be captured?|Busca un jaque sin salida. ¿Puede el rey huir, otra pieza bloquear el jaque o capturar al atacante?|ऐसी शह ढूँढें जिससे राजा न बच सके। क्या वह हट सकता है, बीच में कोई मोहरा आ सकता है या हमला करने वाला मोहरा पिट सकता है?|Procure um xeque sem saída. O rei pode fugir, outra peça pode bloquear o xeque ou capturar o atacante?|Finde ein Schach ohne Ausweg. Kann der König fliehen, eine Figur dazwischenziehen oder den Angreifer schlagen?|Cherchez un échec sans issue. Le roi peut-il fuir, une pièce peut-elle s’interposer ou prendre l’attaquant ?|Cari skak tanpa jalan keluar. Bisakah raja lari, bidak lain menghalangi, atau penyerang ditangkap?|ابحث عن كش لا مفر منه. هل يستطيع الملك الهرب أو يمكن صد الكش أو أخذ القطعة المهاجمة؟
Give check first. Plan a mate for every legal reply, then finish the line against the defence on the board.|Empieza con jaque. Prevé un mate para cada respuesta legal y termina la variante que aparece en el tablero.|पहले शह दें। हर कानूनी जवाब के बाद मात की योजना बनाएँ और बोर्ड पर अगली चाल चलें।|Comece com xeque. Planeje um mate para cada resposta legal e conclua a linha no tabuleiro.|Gib zuerst Schach. Plane für jede legale Antwort ein Matt und spiele die angezeigte Variante zu Ende.|Donnez d’abord échec. Prévoyez un mat pour chaque réponse légale et terminez la variante à l’écran.|Beri skak dahulu. Siapkan mat untuk setiap balasan yang sah, lalu selesaikan variasi di papan.|ابدأ بالكش. خطط لمات بعد كل رد قانوني ثم أكمل اللعب ضد الدفاع الظاهر.
Solve five positions before midnight UTC. A first try without hints earns a green square. Come back tomorrow for a new set.|Resuelve cinco posiciones antes de medianoche UTC. Acierta sin pistas al primer intento para ganar una casilla verde. Vuelve mañana.|UTC मध्यरात्रि से पहले पाँच पहेलियाँ हल करें। बिना संकेत पहली कोशिश में सही चाल पर हरा खाना मिलेगा। कल नया सेट आएगा।|Resolva cinco posições antes da meia-noite UTC. Acerte de primeira sem dicas para ganhar uma casa verde. Volte amanhã.|Löse fünf Stellungen vor Mitternacht UTC. Ohne Tipp im ersten Versuch gibt es ein grünes Feld. Morgen wartet eine neue Serie.|Résolvez cinq positions avant minuit UTC. Un premier essai sans indice donne une case verte. Revenez demain.|Selesaikan lima posisi sebelum tengah malam UTC. Jawaban pertama yang benar tanpa bantuan mendapat petak hijau. Besok ada set baru.|حل خمسة ألغاز قبل منتصف الليل بتوقيت UTC. تحصل على مربع أخضر عند النجاح من أول محاولة دون تلميح. عُد غدًا.
Take turns on one phone or computer without a clock. White starts. Flip the board when you pass the device.|Turnaos en un teléfono u ordenador sin reloj. Empiezan las blancas. Gira el tablero al pasar el dispositivo.|एक ही फ़ोन या कंप्यूटर पर बिना घड़ी के खेलें। सफ़ेद से शुरुआत करें। बारी बदलते समय बोर्ड पलटें।|Revezem no mesmo aparelho sem relógio. As brancas começam. Vire o tabuleiro ao passar o aparelho.|Spielt ohne Uhr am selben Gerät. Weiß beginnt. Dreht das Brett, wenn ihr das Gerät weitergebt.|Jouez à tour de rôle sur le même appareil sans pendule. Les blancs commencent. Retournez le plateau à chaque tour.|Bergantian di satu perangkat tanpa jam. Putih mulai. Balik papan saat berganti giliran.|تبادلا الأدوار على جهاز واحد دون ساعة. يبدأ الأبيض. اقلِبا الرقعة عند تبديل الدور.
Try moving the pawn from e2 to e4. Develop a knight toward the centre, then look for a safe place for your king.|Prueba e2 a e4. Desarrolla un caballo hacia el centro y busca un lugar seguro para tu rey.|पहले प्यादा e2 से e4 चलें। घोड़े को केंद्र की ओर लाएँ और राजा को सुरक्षित करें।|Tente mover o peão de e2 a e4. Desenvolva um cavalo para o centro e proteja o rei.|Ziehe den Bauern von e2 nach e4. Entwickle einen Springer zum Zentrum und sichere deinen König.|Avancez le pion de e2 à e4. Développez un cavalier vers le centre et mettez le roi à l’abri.|Coba majukan pion dari e2 ke e4. Kembangkan kuda ke tengah lalu lindungi raja.|جرّب تحريك البيدق من e2 إلى e4. طوّر حصانًا نحو الوسط ثم ابحث عن مكان آمن للملك.
Race through five mates in one. Share the same five boards with a friend. First tries win, then the faster time breaks a tie.|Resuelve cinco mates en una y comparte las mismas posiciones. Gana quien acierte más a la primera. El tiempo desempata.|एक चाल में मात वाली पाँच पहेलियाँ हल करके दोस्त को वही बोर्ड भेजें। पहली कोशिश के सही जवाब गिने जाएँगे। बराबरी पर कम समय जीतेगा।|Resolva cinco mates em um lance e compartilhe as mesmas posições. Vence quem acertar mais de primeira. O tempo desempata.|Löse fünf direkte Matts und teile dieselben Stellungen. Mehr Ersttreffer gewinnen. Bei Gleichstand zählt die Zeit.|Résolvez cinq mats en un et partagez les mêmes positions. Le plus de réussites au premier essai gagne. Le temps départage les égalités.|Selesaikan lima mat satu langkah dan bagikan posisi yang sama. Jawaban benar pada percobaan pertama menang. Jika seri, waktu tercepat menang.|حل خمسة ألغاز مات في نقلة واحدة وشاركها مع صديق. يفوز صاحب المحاولات الأولى الصحيحة الأكثر، وعند التعادل يفوز الأسرع.
`);
export const slugs = [
  "",
  "play-chess-online",
  "3d-chess",
  "chess-with-friends",
  "chess-vs-computer",
  "chess-puzzles",
  "mate-in-one",
  "mate-in-two",
  "daily-chess-puzzle",
  "two-player-chess",
  "chess-for-beginners",
  "beat-my-chess",
];
export const origin = "https://playverse.minty-12-shar.workers.dev";
export function route(path) {
  const parts = path.split("/").filter(Boolean);
  const lang = codes.includes(parts[0]) ? parts.shift() : "en";
  const slug = parts.shift() || "";
  return { lang, slug, index: slugs.indexOf(slug) };
}
export const pathFor = (lang, i = 0) =>
  "/" + (lang === "en" ? "" : lang + "/") + (i ? slugs[i] + "/" : "");
export function entry(lang, i) {
  const col = codes.indexOf(lang);
  return {
    name: names[i][col],
    description: copy[i][col],
    path: pathFor(lang, i),
  };
}
// Generated once at build time for direct entry and reused after React mounts.
export function guide(lang, i, link=pathFor, standalone=false) {
  const { name, description } = entry(lang, i);
  const links = slugs.map((_, n) => n).filter((n) => n !== i && (!standalone||![1,3,6].includes(n)));
  return `<section class="guide" dir="${lang === "ar" ? "rtl" : "ltr"}">
 <div><small>PLAYVERSE CHESS</small><h1>${name}</h1><p>${description}</p></div>
 <div class="modes">${links
   .map((n) => {
     const e = entry(lang, n);
     return `<a href="${link(lang,n)}">${e.name}</a>`;
   })
   .join("")}</div></section>
 <div class="locales">${codes.map((code) => `<a lang="${code}" hreflang="${code}" href="${link(code, i)}" ${code === lang ? 'aria-current="page"' : ""}>${languages[code]}</a>`).join("")}</div>
 ${standalone ? "" : siteLinks()}`;
}
