{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ic = n => `<svg aria-hidden="true"><use href="#${n}"/></svg>`;
const still = matchMedia('(prefers-reduced-motion:reduce)');

/* The words are the app's own, in its eight guide languages. */
const LANG = {
  en: {"n": "English", "loc": "en-US", "hi": ["Good morning", "Good afternoon", "Good evening"], "sep": ",", "w": "Welcome! We hope you have a relaxing stay by the lake.", "out": "Checkout", "today": "today", "tap": "Tap anywhere to open the guide", "back": "Return to standby", "stay": "How was your stay?", "scan": "Scan for guide", "by": "Powered by NovaWelo", "wx": ["Now {}", "High {}", "Low {}"], "wifi": ["WiFi", "Get connected"], "rules": ["House rules", "Simple guidelines"], "car": ["Parking", "Where to park"], "call": ["Emergency", "Get help if needed"], "star": ["Recommendations", "Eat, visit and enjoy"], "bag": ["Extras", "Add to your stay"], "key": ["Arrival", "Getting here and in"], "cup": ["Appliance guide", "How things work"]},
  fr: {"n": "Français", "loc": "fr-FR", "hi": ["Bonjour", "Bon après-midi", "Bonsoir"], "sep": ",", "w": "Bienvenue ! Nous vous souhaitons un séjour reposant au bord du lac.", "out": "Départ", "today": "aujourd’hui", "tap": "Touchez l’écran pour ouvrir le guide", "back": "Retour à l’accueil", "stay": "Comment s’est passé votre séjour ?", "scan": "Guide à scanner", "by": "Propulsé par NovaWelo", "wx": ["Maintenant {}", "Max. {}", "Min. {}"], "wifi": ["Wi-Fi", "Se connecter"], "rules": ["Règlement intérieur", "Quelques règles simples"], "car": ["Stationnement", "Où se garer"], "call": ["Urgences", "Besoin d’aide ?"], "star": ["Recommandations", "Manger, visiter, profiter"], "bag": ["Suppléments", "Pour votre séjour"], "key": ["Arrivée", "Venir et entrer"], "cup": ["Appareils", "Comment ça marche"]},
  es: {"n": "Español", "loc": "es-ES", "hi": ["Buenos días", "Buenas tardes", "Buenas noches"], "sep": ",", "w": "¡Bienvenidos! Esperamos que disfruten de una estancia relajante junto al lago.", "out": "Salida", "today": "hoy", "tap": "Toca la pantalla para abrir la guía", "back": "Volver al inicio", "stay": "¿Qué tal tu estancia?", "scan": "Escanea la guía", "by": "Con tecnología de NovaWelo", "wx": ["Ahora {}", "Máx. {}", "Mín. {}"], "wifi": ["Wifi", "Conéctate"], "rules": ["Normas de la casa", "Normas sencillas"], "car": ["Aparcamiento", "Dónde aparcar"], "call": ["Emergencias", "Ayuda si la necesitas"], "star": ["Recomendaciones", "Comer, visitar y disfrutar"], "bag": ["Extras", "Añade a tu estancia"], "key": ["Llegada", "Cómo llegar y entrar"], "cup": ["Electrodomésticos", "Cómo funciona todo"]},
  de: {"n": "Deutsch", "loc": "de-DE", "hi": ["Guten Morgen", "Guten Tag", "Guten Abend"], "sep": ",", "w": "Willkommen! Wir wünschen Ihnen einen erholsamen Aufenthalt am See.", "out": "Check-out", "today": "heute", "tap": "Zum Öffnen auf den Bildschirm tippen", "back": "Zurück zum Startbildschirm", "stay": "Wie war Ihr Aufenthalt?", "scan": "Für den Guide scannen", "by": "Bereitgestellt von NovaWelo", "wx": ["Jetzt {}", "Max. {}", "Min. {}"], "wifi": ["WLAN", "WLAN nutzen"], "rules": ["Hausregeln", "Einfache Regeln"], "car": ["Parken", "Wo Sie parken können"], "call": ["Notfall", "Hilfe im Notfall"], "star": ["Empfehlungen", "Essen und Ausflüge"], "bag": ["Extras", "Für Ihren Aufenthalt"], "key": ["Anreise", "Anreise und Zugang"], "cup": ["Geräteanleitungen", "So funktioniert alles"]},
  pt: {"n": "Português", "loc": "pt-BR", "hi": ["Bom dia", "Boa tarde", "Boa noite"], "sep": ",", "w": "Boas-vindas! Desejamos uma estadia relaxante à beira do lago.", "out": "Check-out", "today": "hoje", "tap": "Toque na tela para abrir o guia", "back": "Voltar à tela inicial", "stay": "Como foi sua estadia?", "scan": "Escaneie o guia", "by": "Desenvolvido por NovaWelo", "wx": ["Agora {}", "Máx. {}", "Mín. {}"], "wifi": ["Wi-Fi", "Conecte-se"], "rules": ["Regras da casa", "Regras simples"], "car": ["Estacionamento", "Onde estacionar"], "call": ["Emergência", "Ajuda quando precisar"], "star": ["Recomendações", "Comer, passear, curtir"], "bag": ["Extras", "Para a sua estadia"], "key": ["Chegada", "Como chegar e entrar"], "cup": ["Eletrodomésticos", "Como tudo funciona"]},
  zh: {"n": "中文", "loc": "zh-CN", "hi": ["早上好", "下午好", "晚上好"], "sep": "，", "w": "欢迎！祝您在湖畔度过轻松愉快的时光。", "out": "退房", "today": "今天", "tap": "点击屏幕任意位置打开指南", "back": "返回待机画面", "stay": "您的入住体验如何？", "scan": "扫码看指南", "by": "由 NovaWelo 提供", "wx": ["现在 {}", "最高 {}", "最低 {}"], "wifi": ["Wi-Fi", "连接网络"], "rules": ["房屋守则", "简单守则"], "car": ["停车", "停车位置"], "call": ["紧急情况", "需要时寻求帮助"], "star": ["推荐", "吃喝玩乐"], "bag": ["附加服务", "为入住增添服务"], "key": ["到达与入住", "怎么来，怎么进门"], "cup": ["电器使用指南", "使用方法"]},
  ja: {"n": "日本語", "loc": "ja-JP", "hi": ["おはようございます", "こんにちは", "こんばんは"], "sep": "、", "w": "ようこそ！湖畔でゆったりとお過ごしください。", "out": "チェックアウト", "today": "本日", "tap": "画面をタップするとガイドが開きます", "back": "待機画面に戻る", "stay": "ご滞在はいかがでしたか？", "scan": "スキャンしてガイドを見る", "by": "Powered by NovaWelo", "wx": ["現在 {}", "最高 {}", "最低 {}"], "wifi": ["Wi-Fi", "インターネットに接続"], "rules": ["ハウスルール", "簡単なルール"], "car": ["駐車場", "駐車場所"], "call": ["緊急時", "困ったときは"], "star": ["おすすめ", "食べる・巡る・楽しむ"], "bag": ["オプション", "ご滞在をもっと快適に"], "key": ["到着・チェックイン", "アクセスと入室方法"], "cup": ["設備・家電の使い方", "設備の使い方"]},
  ko: {"n": "한국어", "loc": "ko-KR", "hi": ["좋은 아침입니다", "안녕하세요", "좋은 저녁입니다"], "sep": ",", "w": "환영합니다! 호숫가에서 편안한 시간 보내시기 바랍니다.", "out": "체크아웃", "today": "오늘", "tap": "화면을 누르면 가이드가 열립니다", "back": "대기 화면으로 돌아가기", "stay": "숙박은 어떠셨나요?", "scan": "스캔하여 가이드 보기", "by": "Powered by NovaWelo", "wx": ["현재 {}", "최고 {}", "최저 {}"], "wifi": ["와이파이", "인터넷 연결하기"], "rules": ["숙소 이용 규칙", "간단한 이용 규칙"], "car": ["주차", "주차할 곳"], "call": ["긴급 상황", "도움이 필요할 때"], "star": ["추천 장소", "먹고, 보고, 즐기기"], "bag": ["추가 서비스", "숙박을 더 즐겁게"], "key": ["도착 및 입실", "오시는 길과 입실 방법"], "cup": ["가전제품 사용법", "사용 방법"]}
};
const ORDER = ['wifi', 'key', 'rules', 'car', 'call', 'star', 'cup', 'bag'];
const list = a => `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
const items = a => a.map(([b, i, p]) => `<div class="it"><b>${b}</b>${i ? `<i>${i}</i>` : ''}<br>${p}</div>`).join('');
/* what the sample host wrote, as the guide shows it in each language */
const SAY = {
  en: {"net": ["Network name (SSID)", "Password"], "key": ["Turn left after the red barn. The cottage is the last house before the lake", "Park by the porch. Check-in is from 3 PM", "The key box is beside the front door. Your host sends you the code"], "rules": ["No smoking indoors", "Quiet hours are 10 PM to 8 AM", "No parties or events", "Please treat the home as your own"], "car": ["Park in the gravel spot on the left of the driveway", "One vehicle only. More parking on Shore Road, 3 minutes away", "The driveway is steep in winter, so please drive slowly"], "call": ["Police, fire or ambulance: call 911", "Your host: (555) 014-2290, any time", "Water shut-off: under the kitchen sink, turn clockwise"], "star": ["Breakfast", "Try the blueberry scones. Go before 9 AM on weekends.", "Outdoors", "Easy 2-mile loop through the woods, 5 minutes by car."], "cup": ["Coffee maker: fill the tank, add a pod and press the large button", "Fireplace: turn the wall switch on, and off again before bed", "Washer: one pod, then Normal and Start"], "bag": ["Late checkout", "Stay until 2 PM instead of 11 AM.", "Kayak for the day", "Two paddles and life jackets are included."], "clock": ["Load the dishwasher and start it", "Leave the keys on the kitchen counter", "Close the windows and lock the door"]},
  fr: {"key": ["Tournez à gauche après la grange rouge. Le cottage est la dernière maison avant le lac", "Garez-vous près du porche. Arrivée à partir de 15 h", "La boîte à clés est à côté de la porte d’entrée. Votre hôte vous envoie le code"], "rules": ["Interdiction de fumer à l’intérieur", "Heures calmes de 22 h à 8 h", "Pas de fêtes ni d’événements", "Faites comme chez vous, avec soin"], "car": ["Garez-vous sur l’emplacement en gravier à gauche de l’allée", "Un seul véhicule. Autres places sur Shore Road, à 3 minutes", "L’allée est raide en hiver : roulez doucement"], "call": ["Police, pompiers ou ambulance : appelez le 911", "Votre hôte : (555) 014-2290, à toute heure", "Arrivée d’eau : sous l’évier de la cuisine, tournez dans le sens horaire"], "star": ["Petit-déjeuner", "Goûtez les scones aux myrtilles. Le week-end, allez-y avant 9 h.", "Plein air", "Boucle facile de 3 km dans les bois, à 5 minutes en voiture."], "cup": ["Cafetière : remplissez le réservoir, ajoutez une capsule et appuyez sur le gros bouton", "Cheminée : allumez-la à l’interrupteur mural et éteignez-la avant de dormir", "Lave-linge : une dose, puis Normal et Start"], "bag": ["Départ tardif", "Restez jusqu’à 14 h au lieu de 11 h.", "Kayak pour la journée", "Deux pagaies et des gilets de sauvetage sont inclus."], "clock": ["Remplissez le lave-vaisselle et lancez-le", "Laissez les clés sur le plan de travail de la cuisine", "Fermez les fenêtres et verrouillez la porte"], "net": ["Nom du réseau (SSID)", "Mot de passe"]},
  es: {"key": ["Gira a la izquierda después del granero rojo. La cabaña es la última casa antes del lago", "Aparca junto al porche. La entrada es a partir de las 15:00", "La caja de llaves está junto a la puerta principal. Tu anfitrión te envía el código"], "rules": ["No fumar en el interior", "Horas de silencio de 22:00 a 8:00", "Sin fiestas ni eventos", "Cuida la casa como si fuera tuya"], "car": ["Aparca en la zona de grava, a la izquierda de la entrada", "Solo un vehículo. Más aparcamiento en Shore Road, a 3 minutos", "La entrada es empinada en invierno: conduce despacio"], "call": ["Policía, bomberos o ambulancia: llama al 911", "Tu anfitrión: (555) 014-2290, a cualquier hora", "Llave del agua: bajo el fregadero, gira en sentido horario"], "star": ["Desayuno", "Prueba los scones de arándanos. Los fines de semana, ve antes de las 9:00.", "Aire libre", "Ruta circular fácil de 3 km por el bosque, a 5 minutos en coche."], "cup": ["Cafetera: llena el depósito, pon una cápsula y pulsa el botón grande", "Chimenea: enciéndela con el interruptor de la pared y apágala antes de dormir", "Lavadora: una cápsula, luego Normal y Start"], "bag": ["Salida tardía", "Quédate hasta las 14:00 en lugar de las 11:00.", "Kayak por un día", "Incluye dos remos y chalecos salvavidas."], "clock": ["Llena el lavavajillas y ponlo en marcha", "Deja las llaves en la encimera de la cocina", "Cierra las ventanas y la puerta con llave"], "net": ["Nombre de la red (SSID)", "Contraseña"]},
  de: {"key": ["Biegen Sie nach der roten Scheune links ab. Das Cottage ist das letzte Haus vor dem See", "Parken Sie an der Veranda. Check-in ist ab 15 Uhr", "Der Schlüsselkasten ist neben der Haustür. Den Code schickt Ihnen Ihr Gastgeber"], "rules": ["Rauchen im Haus ist nicht erlaubt", "Ruhezeit ist von 22 bis 8 Uhr", "Keine Partys oder Veranstaltungen", "Bitte behandeln Sie das Haus wie Ihr eigenes"], "car": ["Parken Sie auf dem Kiesplatz links neben der Einfahrt", "Nur ein Fahrzeug. Weitere Parkplätze an der Shore Road, 3 Minuten entfernt", "Die Einfahrt ist im Winter steil, bitte langsam fahren"], "call": ["Polizei, Feuerwehr oder Rettungsdienst: 911 anrufen", "Ihr Gastgeber: (555) 014-2290, jederzeit", "Wasser abstellen: unter der Küchenspüle, im Uhrzeigersinn drehen"], "star": ["Frühstück", "Probieren Sie die Blaubeer-Scones. Am Wochenende am besten vor 9 Uhr.", "Natur", "Leichter Rundweg von 3 km durch den Wald, 5 Minuten mit dem Auto."], "cup": ["Kaffeemaschine: Tank füllen, Kapsel einlegen und die große Taste drücken", "Kamin: am Wandschalter einschalten und vor dem Schlafengehen ausschalten", "Waschmaschine: ein Waschmittel-Pod, dann Normal und Start"], "bag": ["Später Check-out", "Bleiben Sie bis 14 Uhr statt bis 11 Uhr.", "Kajak für einen Tag", "Zwei Paddel und Schwimmwesten sind inklusive."], "clock": ["Spülmaschine einräumen und starten", "Schlüssel auf der Küchenarbeitsplatte lassen", "Fenster schließen und Tür abschließen"], "net": ["Netzwerkname (SSID)", "Passwort"]},
  pt: {"key": ["Vire à esquerda depois do celeiro vermelho. O chalé é a última casa antes do lago", "Estacione perto da varanda. O check-in é a partir das 15h", "A caixa de chaves fica ao lado da porta da frente. Seu anfitrião envia o código"], "rules": ["Não fume dentro de casa", "Horário de silêncio das 22h às 8h", "Sem festas ou eventos", "Cuide da casa como se fosse sua"], "car": ["Estacione na área de cascalho à esquerda da entrada", "Só um veículo. Mais vagas na Shore Road, a 3 minutos", "A entrada é íngreme no inverno, então dirija devagar"], "call": ["Polícia, bombeiros ou ambulância: ligue para 911", "Seu anfitrião: (555) 014-2290, a qualquer hora", "Registro de água: embaixo da pia da cozinha, gire no sentido horário"], "star": ["Café da manhã", "Prove os scones de mirtilo. Nos fins de semana, vá antes das 9h.", "Ar livre", "Trilha circular fácil de 3 km pela mata, a 5 minutos de carro."], "cup": ["Cafeteira: encha o reservatório, coloque uma cápsula e aperte o botão grande", "Lareira: ligue no interruptor da parede e desligue antes de dormir", "Lavadora: uma cápsula, depois Normal e Start"], "bag": ["Check-out tardio", "Fique até as 14h em vez das 11h.", "Caiaque por um dia", "Dois remos e coletes salva-vidas estão incluídos."], "clock": ["Coloque a louça na lava-louças e ligue", "Deixe as chaves na bancada da cozinha", "Feche as janelas e tranque a porta"], "net": ["Nome da rede (SSID)", "Senha"]},
  zh: {"key": ["过了红色谷仓后左转，湖边前的最后一栋就是小屋", "请把车停在门廊旁，下午 3 点起可入住", "钥匙盒在大门旁边，密码由房东发给您"], "rules": ["室内禁止吸烟", "晚上 10 点到早上 8 点请保持安静", "不可举办派对或活动", "请像爱护自己的家一样爱护这里"], "car": ["请停在车道左侧的碎石车位", "限停一辆车。Shore Road 上还有车位，距离 3 分钟", "冬天车道较陡，请慢行"], "call": ["报警、火警或急救：拨打 911", "房东：(555) 014-2290，随时可以联系", "水阀：在厨房水槽下方，顺时针关闭"], "star": ["早餐", "推荐蓝莓司康饼。周末请在上午 9 点前去。", "户外", "轻松的林间环线，约 3 公里，开车 5 分钟到达。"], "cup": ["咖啡机：加满水箱，放入胶囊，按下大按钮", "壁炉：用墙上的开关打开，睡前请关闭", "洗衣机：放一颗洗衣凝珠，选 Normal，再按 Start"], "bag": ["延迟退房", "可住到下午 2 点，而不是上午 11 点。", "皮划艇一日租", "包含两支桨和救生衣。"], "clock": ["把餐具放进洗碗机并启动", "把钥匙留在厨房台面上", "关好窗户，锁好门"], "net": ["网络名称 (SSID)", "密码"]},
  ja: {"key": ["赤い納屋を過ぎたら左折してください。湖の手前にある最後の家です", "玄関ポーチのそばに駐車してください。チェックインは15時からです", "キーボックスは玄関の横にあります。番号はホストからお送りします"], "rules": ["室内は禁煙です", "22時から8時まではお静かにお願いします", "パーティーやイベントはご遠慮ください", "ご自宅のように大切にお使いください"], "car": ["私道の左側にある砂利のスペースに駐車してください", "1台のみ。3分先のShore Roadにも駐車できます", "冬は私道の坂が急なため、ゆっくり走行してください"], "call": ["警察・消防・救急：911に電話", "ホスト：(555) 014-2290（いつでも）", "止水栓：キッチンのシンク下、時計回りに回す"], "star": ["朝食", "ブルーベリースコーンがおすすめ。週末は9時前にどうぞ。", "アウトドア", "森の中を歩く約3kmのやさしい周回コース。車で5分。"], "cup": ["コーヒーメーカー：水を入れ、カプセルをセットして大きなボタンを押す", "暖炉：壁のスイッチでつけ、おやすみ前に消す", "洗濯機：洗剤ポッドを1個入れ、Normal、Startの順に押す"], "bag": ["レイトチェックアウト", "11時ではなく14時までご滞在いただけます。", "カヤック1日レンタル", "パドル2本とライフジャケット付き。"], "clock": ["食器を食洗機に入れて運転を始める", "鍵をキッチンカウンターに置く", "窓を閉めて、ドアに鍵をかける"], "net": ["ネットワーク名 (SSID)", "パスワード"]},
  ko: {"key": ["빨간 헛간을 지나 좌회전하세요. 호수 바로 앞 마지막 집입니다", "현관 옆에 주차하세요. 체크인은 오후 3시부터입니다", "열쇠함은 현관문 옆에 있습니다. 비밀번호는 호스트가 보내 드립니다"], "rules": ["실내 금연", "오후 10시부터 오전 8시까지는 조용히 해 주세요", "파티나 행사는 금지입니다", "내 집처럼 소중히 사용해 주세요"], "car": ["진입로 왼쪽 자갈 공간에 주차하세요", "차량 한 대만 가능합니다. 3분 거리의 Shore Road에도 주차할 수 있습니다", "겨울에는 진입로가 가파르니 천천히 운전하세요"], "call": ["경찰, 소방, 구급차: 911로 전화", "호스트: (555) 014-2290, 언제든지", "수도 밸브: 주방 싱크대 아래, 시계 방향으로 돌리기"], "star": ["아침 식사", "블루베리 스콘을 드셔 보세요. 주말에는 오전 9시 전에 가세요.", "야외 활동", "숲속을 도는 쉬운 3km 코스, 차로 5분 거리입니다."], "cup": ["커피 머신: 물통을 채우고 캡슐을 넣은 뒤 큰 버튼을 누르세요", "벽난로: 벽 스위치로 켜고 주무시기 전에 꺼 주세요", "세탁기: 세제 캡슐 하나를 넣고 Normal, Start를 누르세요"], "bag": ["레이트 체크아웃", "오전 11시 대신 오후 2시까지 머무세요.", "카약 하루 대여", "노 두 개와 구명조끼가 포함됩니다."], "clock": ["식기세척기에 그릇을 넣고 작동시키기", "열쇠를 주방 조리대 위에 두기", "창문을 닫고 문 잠그기"], "net": ["네트워크 이름 (SSID)", "비밀번호"]}
};
function body(view, lang) {
  const t = SAY[lang], a = t[view];
  if (view === 'wifi') return `<div class="wf"><div><small>${t.net[0]}</small><b>LakeviewGuest</b><small>${t.net[1]}</small><b>sunset-dock-2026</b></div><div class="q"><img src="assets/qr-wifi.svg" alt="Sample Wi-Fi code"></div></div>`;
  if (view === 'star') return items([['The Driftwood Café', a[0], a[1]], ['Pine Ridge Trail', a[2], a[3]]]);
  if (view === 'bag') return items([[a[0], '$30', a[1]], [a[2], '$45', a[3]]]);
  return list(a);
}

const fresh = () => ({view: 'std', lang: 'en', home: 'Lakeview Cottage', name: 'Emma', w: null, out: '11:00 AM', now: null, off: null, rate: -1, last: false, dim: false, hot: '', wx: [19, 22, 11]});
function screen(s) {
  const L = LANG[s.lang], now = s.now || new Date(), h = now.getHours();
  const time = `${h % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}<small>${h < 12 ? 'AM' : 'PM'}</small>`;
  const day = d => d.toLocaleDateString(L.loc, {weekday: 'short', month: 'short', day: 'numeric'});
  const date = now.toLocaleDateString(L.loc, {weekday: 'long', month: 'long', day: 'numeric'});
  const off = s.off || new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3);
  const hi = L.hi[h < 12 ? 0 : h < 18 ? 1 : 2] + (s.name ? L.sep : ''), out = s.last ? L.today : day(off);
  const pn = `<div class="pn">${esc(s.home)}</div>`, by = `<div class="pw">${ic('home')}${L.by}</div>`, w = esc(s.w ?? L.w);
  const on = s.view === 'menu' ? s.under : s.view;
  let v;
  if (on === 'std') v = `<div class="v std" lang="${s.lang}">${pn}<div class="hr"></div>
    <div class="l"><div class="hi">${hi}<em>${esc(s.name)}</em></div><div class="w">${w}</div><div class="o">${L.out} <b>${out} · ${s.out}</b></div></div>
    <button class="pill tongue" data-go="menu" aria-label="Language">${ic('globe')}EN · FR · 中 · 日 · 한</button>
    <div class="r"><div class="d">${date}</div><div class="t">${time}</div><div class="wx">${ic('cloud')}${L.wx.map((x, i) => x.replace('{}', s.wx[i] + '°')).join('<i>·</i>')}</div>${s.last ? `<div class="pill stars">${L.stay}${[0, 1, 2, 3, 4].map(i => `<svg class="${i <= s.rate ? 'f' : ''}"><use href="#star"/></svg>`).join('')}</div>` : ''}</div>
    <button class="pill tap" data-go="gd">${ic('book')}<i></i>${L.tap}${ic('next')}</button>${by}
    <div class="code"><img src="assets/qr-site.svg" alt=""><span>${L.scan}</span></div></div>`;
  else if (on === 'gd') v = `<div class="v gd" lang="${s.lang}"><div class="l">${pn}<div class="t">${time}</div><div class="d">${date}</div><div class="hi">${hi} ${esc(s.name)}</div><div class="w">${w}</div></div>
    <div class="r"><button class="out" data-go="clock">${ic('clock')}<span>${L.out} ${out}<b>${s.out}</b></span><span class="e">${ic('next')}</span></button>
    <div class="tiles">${ORDER.map(k => `<button class="tile${s.hot === k ? ' hot' : ''}" data-go="${k}"><span class="disc">${ic(k)}</span><span><b>${L[k][0]}</b><small>${L[k][1]}</small></span><span class="e">${ic('next')}</span></button>`).join('')}</div>
    <div class="foot"><button class="pill" data-go="std">${ic('moon')}${L.back}</button><button class="pill" data-go="menu" aria-label="Language">${ic('globe')}</button></div></div>${by}</div>`;
  const menu = s.view === 'menu' ? `<div class="menu"><div>${Object.entries(LANG).map(([k, l]) => `<button data-lang="${k}" lang="${k}"${k === s.lang ? ' aria-current="true"' : ''}>${l.n}</button>`).join('')}</div></div>` : '';
  if (!v) v = `<div class="v sec" lang="${s.lang}"><div class="hd"><button data-go="gd" aria-label="Back to the guide">${ic('back')}</button>${ic(s.view)}${s.view === 'clock' ? L.out : L[s.view][0]}</div><div class="sheet">${body(s.view, s.lang)}</div></div>`;
  return `${v}${menu}<div class="dim"></div>`;
}
function device(el) {
  el.innerHTML = '<div class="scr"></div>';
  const scr = el.firstChild, d = {s: fresh(), view: ''};
  d.draw = () => {
    scr.innerHTML = screen(d.s);
    if (d.view === d.s.view) scr.firstChild.style.animation = 'none'; // only a change of screen fades
    d.view = d.s.view;
    scr.classList.toggle('dark10', d.s.dim);
  };
  d.draw();
  return d;
}

/* the hero tablet: a visitor drives it, and it goes back to standby when idle, as the app does */
const demo = device($('#demo'));
let idle;
/* for the optional website statistics: which part of the demo was used, never what was typed */
const tell = (part, what) => document.dispatchEvent(new CustomEvent('novawelo:demo', {detail: {part, what}}));
/* an invitation on the tablet itself, until it is first tapped */
const demoEl = $('#demo');
demoEl.classList.add('new');
demoEl.insertAdjacentHTML('beforeend', `<div class="touch" aria-hidden="true">${ic('hand')}Tap to try it</div>`);
$('#demo').addEventListener('click', e => {
  const b = e.target.closest('button'), s = demo.s;
  if (b?.dataset.lang) { s.lang = b.dataset.lang; s.view = s.under; }
  else if (b) { if (b.dataset.go === 'menu') s.under = s.view; s.view = b.dataset.go; }
  else if (s.view === 'std') s.view = 'gd';
  else if (s.view === 'menu') s.view = s.under;
  else return;
  demoEl.classList.remove('new');
  if (b?.dataset.lang) tell('language', s.lang); else if (s.view !== 'menu') tell('screen', s.view);
  const keep = $('#demo').contains(document.activeElement);
  demo.draw();
  if (keep) $('#demo button')?.focus({preventScroll: true});
  clearTimeout(idle);
  idle = setTimeout(() => { demo.s = fresh(); demo.draw(); }, 75000);
});
setInterval(() => { if (demo.s.view === 'std') demo.draw(); }, 20000);

/* questions */
const Q = [['wifi', 'What’s the Wi-Fi password?'], ['car', 'Where do we park?'], ['clock', 'What time is checkout?'], ['cup', 'How does the coffee maker work?'], ['star', 'Anywhere good for dinner?'], ['rules', 'Are pets okay?'], ['bag', 'Could we check out late?'], ['call', 'Who do I call if something breaks?'], ['moon', 'When are quiet hours?'], ['book', 'Where are the extra towels?']];
const lane = a => { const h = a.map(([i, t]) => `<span>${ic(i)}${t}</span>`).join(''), hid = h.replaceAll('<span>', '<span aria-hidden="true">'); return `<div class="lane">${h}${hid}${hid}${hid}</div>`; };
$('#mq').innerHTML = lane(Q.slice(0, 5)) + lane(Q.slice(5));
$('#pause').onclick = e => { const on = $('#mq').classList.toggle('stop'); e.target.textContent = on ? 'Play' : 'Pause'; e.target.setAttribute('aria-pressed', on); };

/* one stay */
const stay = $('#stay'), arts = [...stay.querySelectorAll('article')];
const at = (d, h, m) => new Date(2026, 5, d, h, m); // a Thursday-to-Tuesday stay in June 2026
const base = {...fresh(), off: at(9, 11, 0)};
const SCENE = [
  {now: at(4, 15, 0)}, {view: 'wifi', now: at(4, 15, 5)}, {view: 'gd', now: at(5, 18, 40)}, {now: at(5, 22, 0), dim: true, wx: [13, 21, 11]}, {now: at(9, 9, 58), last: true, rate: 4, wx: [16, 24, 12]}
];
/* all five screens are there from the start, one over the other; scrolling slides the next one up, so two screens never show through each other */
$('#story').inert = true;
$('#story').innerHTML = `<div class="reel">${SCENE.map(s => `<div class="scr${s.dim ? ' dark10' : ''}">${screen({...base, ...s})}</div>`).join('')}</div>`;
const layers = [...$('#story .reel').children];
$('#float').innerHTML = [
  `<div data-f="0"><h4>${ic('cal')}Booking calendars</h4><p class="now"><span>Thu – Tue</span><span>Emma</span></p><p><span>Tue – Sat</span><span>Lucas</span></p></div>`,
  `<div data-f="1"><h4>${ic('wifi')}LakeviewGuest</h4>Emma’s phone is connected</div>`,
  `<div data-f="4" class="rev"><img src="assets/qr-site.svg" alt=""><span><b>Thank you, Emma!</b><br>Scan to leave a public review.</span></div>`
].join('');
const floats = [...$('#float').children];
/* Friday's guide goes round its languages while it is the one on show */
const tongues = Object.keys(LANG).map(lang => { const t = document.createElement('template'); t.innerHTML = screen({...base, ...SCENE[2], lang}); return t.content.firstElementChild; });
layers[2].querySelector('.v').replaceWith(tongues[1]);
let tick, turn = 1;
function talk(on) {
  if (!on) { clearInterval(tick); tick = 0; }
  else if (!tick && !still.matches) tick = setInterval(() => { const old = [...layers[2].querySelectorAll('.v')]; const next = tongues[++turn % tongues.length]; next.classList.add('in'); layers[2].append(next); setTimeout(() => old.forEach(o => o !== next && o.remove()), 800); }, 2300);
}
/* Sun and moon follow the scroll, as shares of the sky: [step, x, y]. The sun is high at arrival,
   sets behind the hills on Friday, and is up again on the other side on the last day. */
const WIDE = {sun: [[0, .84, .15], [1, .9, .24], [2, .395, .715], [2.6, .37, 1.05], [3.2, .99, .7], [4, .885, .21]], moon: [[2.2, .6, .5], [3, .74, .175], [3.8, .82, -.2]]};
const TALL = {sun: [[0, .76, .125], [1, .86, .15], [2, .78, .165], [2.6, .74, .5], [3.2, .2, .5], [4, .24, .155]], moon: [[2.2, .5, .4], [3, .72, .137], [3.8, .82, -.2]]};
function place(el, path, p, w, h) {
  let i = 0;
  while (i < path.length - 2 && p > path[i + 1][0]) i++;
  const a = path[i], b = path[i + 1], f = Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0]))), e = f * f * (3 - 2 * f);
  el.style.transform = `translate(${(a[1] + (b[1] - a[1]) * e) * w}px,${(a[2] + (b[2] - a[2]) * e) * h}px)`;
}
const sky = $('#sky'), sun = $('#sun'), moon = $('#luna'), low = sun.querySelector('.low'), high = sun.querySelector('.high');
stay.classList.add('js');
const clamp = x => Math.min(1, Math.max(0, x));
const AIR = [...sky.querySelectorAll('.air')], stars = sky.querySelector('.stars'), clouds = sky.querySelector('.clouds'), dusk = sky.querySelector('.dusk');
function show(el, o) { el.style.opacity = o.toFixed(3); el.style.visibility = o > 0 ? 'visible' : 'hidden'; }
/* p runs from 0 to 4, one per step, and everything in the section is drawn from it */
function draw(p) {
  const small = innerWidth <= 820, w = sky.clientWidth;
  const h = small ? parseFloat(getComputedStyle($('.stage')).paddingTop) / 150 * 844 : sky.clientHeight; // on a phone the sky is the strip above the tablet
  const way = small ? TALL : WIDE, night = clamp(1 - Math.abs(p - 3) * 1.25);
  place(sun, way.sun, p, w, h); place(moon, way.moon, p, w, h);
  show(sun, clamp(Math.max(2.6 - p, p - 3.2) * 6)); show(moon, clamp(1.6 - Math.abs(p - 3) * 2.4));
  show(low, clamp(p - 1)); show(high, clamp(2 - p));
  AIR.forEach((a, i) => show(a, i ? clamp(p - i + 1) : 1));
  show(stars, night); show(dusk, night * .75); show(clouds, .75 - night * .68);
  layers.forEach((l, i) => { const o = i ? clamp((p - i + .5) / .5 + .5) : 1, over = i < 4 && p - i > .75; l.style.visibility = o > 0 && !over ? 'visible' : 'hidden'; l.style.transform = `translate3d(0,${((1 - o) * 100).toFixed(2)}%,0)`; });
  const words = (el, i, far, soft) => { const d = p - i; show(el, clamp((.5 - Math.abs(d)) / soft)); el.style.transform = `translate3d(0,${(-d * far).toFixed(1)}px,0)`; };
  arts.forEach((a, i) => words(a, i, small ? 64 : 150, .2));
  floats.forEach(f => words(f, +f.dataset.f, small ? 40 : 90, .08));
  talk(Math.abs(p - 2) < .7);
}
/* the drawn position follows the finger closely and evens out its jumps */
let cur = -1, want = 0, last = 0, busy = false;
function aim() {
  $('#nav').classList.toggle('on', scrollY > 60);
  const run = stay.offsetHeight - sky.offsetHeight;
  want = 4 * clamp((-stay.getBoundingClientRect().top / run - .04) / .9); // it rests a little at both ends
  if (!busy && Math.abs(want - cur) > .0005) { busy = true; last = performance.now(); requestAnimationFrame(step); }
}
function step(t) {
  const gap = want - cur;
  cur = cur < 0 || still.matches || Math.abs(gap) < .001 || Math.abs(gap) > 1.5 ? want : cur + gap * (1 - Math.exp(-Math.max(1, t - last) / 70));
  last = t; draw(cur);
  if (cur !== want) requestAnimationFrame(step); else busy = false;
}
addEventListener('scroll', aim, {passive: true});
addEventListener('resize', () => { cur = -1; aim(); });
aim();

/* edit on the phone, see it on the tablet */
const live = device($('#live')); $('#live .scr').inert = true;
const sync = () => {
  Object.assign(live.s, {home: $('#fHome').value.trim() || 'Your property', name: $('#fName').value.trim(), w: $('#fWel').value, out: $('#fOut').value});
  $('#ptitle').textContent = live.s.home; live.draw();
};
$('#form').addEventListener('input', () => { sync(); tell('edit', 'preview'); }); sync();
}
