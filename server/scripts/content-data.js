// Системийн анхны контент: npm run db:seed:content уншина.
// Хичээлийн нэр, код нь МУИС-ийн хичээлийн жагсаалтаас; оюутан, асуулт, хариулт нь зохиомол.
// Хугацааг "одоогоос хэдэн цагийн өмнө" гэж өгнө (ago), хариултынхыг асуултаас хойш хэдэн цаг (after).

const D = 24; // нэг өдөр = 24 цаг

// key: доорх асуулт, хариултад ашиглах товч нэр. Имэйл: <key>@example.com
export const users = [
  { key: 'anujin', name: 'Анужин', faculty: 'МТЭС', year: 4, helps: ['ds', 'algo', 'db'] },
  { key: 'bilguun', name: 'Билгүүн', faculty: 'МТЭС', year: 4, helps: ['web', 'db', 'oop'] },
  { key: 'temuulen', name: 'Тэмүүлэн', faculty: 'МТЭС', year: 3, helps: ['web', 'intro'] },
  { key: 'oyunchimeg', name: 'Оюунчимэг', faculty: 'МТЭС', year: 3, helps: ['prob', 'os'] },
  { key: 'nomin', name: 'Номин', faculty: 'МТЭС', year: 2, helps: ['intro', 'oop'] },
  { key: 'tuguldur', name: 'Төгөлдөр', faculty: 'МТЭС', year: 2, helps: [] },
  { key: 'enkhjin', name: 'Энхжин', faculty: 'МТЭС', year: 1, helps: [] },
  { key: 'khulan', name: 'Хулан', faculty: 'МТЭС', year: 1, helps: [] },
  { key: 'munkherdene', name: 'Мөнх-Эрдэнэ', faculty: 'ШУС', year: 3, helps: ['linalg', 'calc'] },
  { key: 'sarnai', name: 'Сарнай', faculty: 'ШУС', year: 2, helps: ['micro'] },
  { key: 'dulguun', name: 'Дөлгөөн', faculty: 'ШУС', year: 4, helps: ['phys'] },
  { key: 'erdenebat', name: 'Эрдэнэбат', faculty: 'ШУС', year: 3, helps: ['chem'] },
  { key: 'ariunzaya', name: 'Ариунзаяа', faculty: 'ШУС', year: 1, helps: [] },
];

// school: сургуулийн товч нэр, dept: тэнхимийн нэр (db/schools.csv-тэй яг ижил)
const MCS = 'Мэдээлэл, компьютерийн ухааны тэнхим';
export const subjects = [
  { key: 'intro', code: 'CSSW101', name: 'Программчлалын үндэс', school: 'МТЭС', dept: MCS, by: 'nomin' },
  { key: 'ds', code: 'ICSI202', name: 'Өгөгдлийн бүтэц', school: 'МТЭС', dept: MCS, by: 'anujin' },
  { key: 'algo', code: 'CSII200', name: 'Алгоритмын үндэс', school: 'МТЭС', dept: MCS, by: 'anujin' },
  { key: 'oop', code: 'ICSI201', name: 'Объект хандлагат программчлал', school: 'МТЭС', dept: MCS, by: 'nomin' },
  { key: 'db', code: 'ICSI311', name: 'Өгөгдлийн сангийн систем', school: 'МТЭС', dept: MCS, by: 'bilguun' },
  { key: 'web', code: 'ICSI301', name: 'Веб аппликейшн', school: 'МТЭС', dept: MCS, by: 'bilguun' },
  { key: 'prob', code: 'ICSI203', name: 'Магадлал статистик', school: 'МТЭС', dept: MCS, by: 'oyunchimeg' },
  { key: 'os', code: 'ICSI207', name: 'Үйлдлийн системийн онол', school: 'МТЭС', dept: MCS, by: 'oyunchimeg' },
  { key: 'linalg', code: 'HONM111', name: 'Шугаман алгебр', school: 'ШУС', dept: 'Математикийн тэнхим', by: 'munkherdene' },
  { key: 'calc', code: 'MATA113', name: 'Математик анализын үндэс 1', school: 'ШУС', dept: 'Математикийн тэнхим', by: 'munkherdene' },
  { key: 'micro', code: 'ECON101', name: 'Микро эдийн засаг', school: 'ШУС', dept: 'Эдийн засгийн тэнхим', by: 'sarnai' },
  { key: 'chem', code: 'CHEM201', name: 'Ерөнхий хими 1', school: 'ШУС', dept: 'Химийн тэнхим', by: 'erdenebat' },
  { key: 'phys', code: 'PHYS101', name: 'Ерөнхий физик', school: 'ШУС', dept: 'Физикийн тэнхим', by: 'dulguun' },
];

// Асуулт: answers[].votes = "тустай" гэж үнэлсэн оюутнууд, accepted = асуугч "тусалсан" гэж тэмдэглэсэн
export const questions = [
  // ------------------------------------------------------------ Өгөгдлийн бүтэц
  {
    subject: 'ds', author: 'khulan', ago: 19 * D,
    title: 'Stack ба queue-ийн ялгааг амьдралын жишээгээр тайлбарлана уу',
    body: 'Лекц дээр LIFO, FIFO гэж заасан ч хаана хэрэглэгддэгийг сайн ойлгохгүй байна. Код дээр хэрхэн ашигладаг жишээ байвал их тус болно.',
    answers: [{
      author: 'anujin', after: 3, accepted: true, votes: ['khulan', 'enkhjin', 'tuguldur', 'nomin'],
      body: 'Stack нь LIFO: хамгийн сүүлд орсон нь хамгийн түрүүнд гарна. Хөтчийн "Буцах" товч, текст засварлагчийн Ctrl+Z, функцийн дуудлагууд stack дээр хадгалагддаг.\n\nQueue нь FIFO: эхэлж орсон нь эхэлж гарна. Хэвлэгчийн дараалал, банкны дугаарын машин, BFS алгоритм queue ашигладаг.\n\nJava дээр хоёуланг нь ArrayDeque-ээр хийж болно:\n\n```java\nDeque<Integer> stack = new ArrayDeque<>();\nstack.push(1); stack.push(2);\nstack.pop();      // 2\n\nDeque<Integer> queue = new ArrayDeque<>();\nqueue.offer(1); queue.offer(2);\nqueue.poll();     // 1\n```\n\nЯлгаа нь зөвхөн аль үзүүрээс нь гаргаж авах вэ гэдэгт л байгаа.',
    }],
    comments: [{ author: 'khulan', on: 0, after: 5, body: 'Ctrl+Z-ийн жишээ маш ойлгомжтой байлаа, баярлалаа!' }],
  },
  {
    subject: 'ds', author: 'tuguldur', ago: 15 * D,
    title: 'Linked list-ийг массиваас хэзээ илүү гэж үзэх вэ?',
    body: 'Бие даалтад linked list хэрэгжүүлэх ёстой. Гэхдээ массив хурдан юм шиг санагдаад байна. Linked list ямар тохиолдолд давуу вэ?',
    answers: [
      {
        author: 'anujin', after: 6, accepted: true, votes: ['tuguldur', 'khulan'],
        body: 'Гол ялгаа нь элемент нэмэх, хасах ба индексээр хандах үйлдлийн өртөг:\n\n- Массивт i-р элемент рүү O(1) хугацаанд хандана. Харин дунд нь элемент оруулахад араас нь бүгдийг шилжүүлэх тул O(n).\n- Linked list-д i-р элемент хүртэл гүйх тул O(n). Харин аль хэдийн олсон зангилааны ард оруулах, хасах нь O(1).\n\nТиймээс элементийг ихэвчлэн эхэнд нь эсвэл дунд нь байнга нэмж, хасдаг бол linked list тохиромжтой. Индексээр их хандах, эсвэл хурд чухал бол массив илүү: элементүүд санах ойд дараалж байрладаг тул кэш сайн ажилладаг.',
      },
      {
        author: 'nomin', after: 20, votes: ['khulan'],
        body: 'Нэмж хэлэхэд, массивын хэмжээ дүүрвэл бүтнээр нь том санах ой руу хуулдаг. Linked list-д ийм асуудал гардаггүй ч зангилаа бүр дараагийнхаа заагчийг хадгалах тул илүү санах ой зарцуулдаг.',
      },
    ],
  },
  {
    subject: 'ds', author: 'enkhjin', anonymous: true, ago: 9 * D,
    title: 'Binary search tree-ээс хоёр хүүхэдтэй зангилааг хэрхэн устгах вэ?',
    body: 'Навч болон нэг хүүхэдтэй зангилааг устгахыг ойлгосон. Хоёр хүүхэдтэй үед юуг нь орлуулах ёстойг ойлгохгүй байна.',
    answers: [{
      author: 'anujin', after: 4, accepted: true, votes: ['enkhjin', 'khulan', 'nomin'],
      body: 'Хоёр хүүхэдтэй зангилааг шууд хасвал мод хоёр хуваагдана. Иймээс түүний утгыг дарааллаараа дараагийн утгаар (inorder successor) солино: энэ нь баруун дэд модны хамгийн зүүн зангилаа.\n\n1. Баруун дэд модноос хамгийн бага утгыг ол.\n2. Устгах зангилааны утгыг тэрээр соль.\n3. Тэр хамгийн бага зангилааг баруун дэд модноос устга. Түүнд зүүн хүүхэд байхгүй тул энгийн тохиолдол болно.\n\n```java\nNode delete(Node n, int key) {\n    if (n == null) return null;\n    if (key < n.key) n.left = delete(n.left, key);\n    else if (key > n.key) n.right = delete(n.right, key);\n    else {\n        if (n.left == null) return n.right;\n        if (n.right == null) return n.left;\n        Node m = n.right;\n        while (m.left != null) m = m.left;   // inorder successor\n        n.key = m.key;\n        n.right = delete(n.right, m.key);\n    }\n    return n;\n}\n```',
    }],
  },
  {
    subject: 'ds', author: 'khulan', ago: 20,
    title: 'Heap sort-ийн хугацааны үнэлгээ яагаад O(n log n) байдаг вэ?',
    body: 'Heap үүсгэх нь O(n) гэж уншсан. Тэгвэл нийтдээ яагаад O(n log n) болдог юм бэ?',
    answers: [],
  },
  // ------------------------------------------------------------ Алгоритмын үндэс
  {
    subject: 'algo', author: 'tuguldur', ago: 17 * D,
    title: 'Давхар for давталттай кодын Big-O-г хэрхэн тооцох вэ?',
    body: 'Дотоод давталт i-ээс эхэлж байгаа үед O(n²) хэвээр үү?\n\n```java\nfor (int i = 0; i < n; i++)\n    for (int j = i; j < n; j++)\n        sum++;\n```',
    answers: [{
      author: 'anujin', after: 2, accepted: true, votes: ['tuguldur', 'enkhjin', 'khulan'],
      body: 'Тийм, O(n²) хэвээр. sum++ хэдэн удаа ажиллахыг тоолъё: i = 0 үед n удаа, i = 1 үед n − 1 удаа, … , сүүлд нь 1 удаа. Нийлбэр нь n(n + 1)/2 ≈ n²/2. Big-O тогтмол коэффициентыг тооцохгүй тул O(n²).\n\nХарин дотоод давталт ингэж өсдөг бол өөр:\n\n```java\nfor (int j = 1; j < n; j *= 2)\n```\n\nЭнэ нь log₂ n удаа ажиллах тул нийтдээ O(n log n) болно.',
    }],
  },
  {
    subject: 'algo', author: 'nomin', ago: 6 * D,
    title: 'Dijkstra сөрөг жинтэй ирмэгтэй граф дээр яагаад буруу ажилладаг вэ?',
    body: 'Лекцийн жишээн дээр буруу зай гарсан. Алгоритмын аль алхам нь сөрөг жинд тохирохгүй байна вэ?',
    answers: [{
      author: 'anujin', after: 5, accepted: true, votes: ['nomin', 'tuguldur'],
      body: 'Dijkstra хамгийн бага зайтай оройг сонгоод түүний зайг "эцсийн" гэж тэмдэглэдэг. Энэ нь цаашдын бүх зам урт л болно гэсэн таамаглал дээр тулгуурладаг. Сөрөг ирмэг байвал хожим олдсон зам эцсийн гэж тэмдэглэсэн зайг багасгаж болох ч алгоритм тэр оройг дахин шалгадаггүй.\n\nЖишээ: A→B = 2, A→C = 5, C→B = −4. Dijkstra эхлээд B-г 2 гэж эцэслэнэ. Гэтэл A→C→B = 1.\n\nСөрөг жинтэй үед Bellman-Ford хэрэглэнэ: O(V·E), мөн сөрөг цикл байгаа эсэхийг илрүүлдэг.',
    }],
  },
  // ------------------------------------------------------------ Өгөгдлийн сангийн систем
  {
    subject: 'db', author: 'nomin', ago: 18 * D,
    title: 'LEFT JOIN ба INNER JOIN-ий ялгаа юу вэ?',
    body: 'Оюутан бүрийн дүнгийн тоог гаргах гэтэл дүнгүй оюутнууд жагсаалтад гарахгүй байна.',
    answers: [
      {
        author: 'bilguun', after: 2, accepted: true, votes: ['nomin', 'tuguldur', 'enkhjin', 'temuulen'],
        body: 'INNER JOIN нь хоёр хүснэгтэд хоёуланд нь тохирох мөртэй мөрийг л буцаана. Дүнгүй оюутан grades хүснэгтэд мөргүй тул алга болж байна.\n\nLEFT JOIN нь зүүн хүснэгтийн бүх мөрийг үлдээж, тохирох мөргүй бол баруун талын баганыг NULL болгоно:\n\n```sql\nSELECT s.name, COUNT(g.id) AS grade_count\n  FROM students s\n  LEFT JOIN grades g ON g.student_id = s.id\n GROUP BY s.id, s.name;\n```\n\nCOUNT(*) биш COUNT(g.id) гэж бичсэнд анхаараарай: NULL-ийг тоолохгүй тул дүнгүй оюутанд 0 гарна.',
      },
      {
        author: 'anujin', after: 7, votes: ['nomin'],
        body: 'Товчхондоо: INNER нь огтлолцол, LEFT нь зүүн хүснэгт бүхэлдээ ба тохирох хэсэг. Ийм асуудалд LEFT JOIN + COUNT(багана) гэдгийг санахад хангалттай.',
      },
    ],
  },
  {
    subject: 'db', author: 'temuulen', ago: 12 * D,
    title: '3NF гэж юу вэ, заавал хүргэх ёстой юу?',
    body: 'Төслийн өгөгдлийн сангаа зохиомжилж байна. Хэвийн хэлбэрүүдийг ойлгож байгаа ч бодит төсөлд 3NF хүртэл заавал хүргэдэг үү?',
    answers: [{
      author: 'bilguun', after: 9, accepted: true, votes: ['temuulen', 'nomin'],
      body: '3NF гэдэг нь түлхүүр биш багана бүр зөвхөн анхдагч түлхүүрээс шууд хамаардаг, өөр түлхүүр биш баганаас хамаардаггүй байх.\n\nЖишээ: orders хүснэгтэд customer_id-тай зэрэгцээд customer_phone хадгалвал утас нь захиалгаас биш харилцагчаас хамаарна. Харилцагч утсаа солиход олон мөрийг засах шаардлагатай болж, зөрүү гарна. Үүнийг customers хүснэгт рүү зөөвөл 3NF болно.\n\nИхэнх төсөлд 3NF хүртэл хүргэх нь зөв эхлэл. Харин тайлан мэт уншилт ихтэй хэсэгт хурдны үүднээс зориуд давхардуулах (denormalization) тохиолдол бий, гэхдээ шалтгаантай байх ёстой.',
    }],
  },
  {
    subject: 'db', author: 'tuguldur', anonymous: true, ago: 4 * D,
    title: 'Transaction-ий ACID шинжийг энгийнээр тайлбарлаж өгөөч',
    body: 'Шалгалтанд гарна гэсэн. Atomicity, Isolation хоёрыг андуураад байна.',
    answers: [{
      author: 'anujin', after: 3, votes: ['enkhjin', 'nomin'],
      body: 'Банкны шилжүүлгээр төсөөлье: А-гаас 10 000₮ хасаж, Б-д нэмнэ.\n\n- Atomicity: хоёр алхам хоёулаа хийгдэнэ, эсвэл аль нь ч хийгдэхгүй. Хасчихаад нэмэхээс өмнө тасарвал бүгд буцна.\n- Consistency: гүйлгээ дууссаны дараа дүрэм (жишээ нь үлдэгдэл сөрөг болохгүй) зөрчигдөхгүй.\n- Isolation: зэрэг явж буй хоёр гүйлгээ бие биеийнхээ дуусаагүй өөрчлөлтийг харахгүй.\n- Durability: COMMIT болсон бол сервер унтарсан ч өөрчлөлт хадгалагдана.\n\nAtomicity нь нэг гүйлгээний дотор, Isolation нь олон гүйлгээний хооронд гэж ялгаж санаарай.',
    }],
  },
  {
    subject: 'db', author: 'oyunchimeg', ago: 2 * D,
    title: 'Индекс нэмэхэд query яагаад хурдан болдог вэ? Сул тал бий юу?',
    body: 'EXPLAIN-д Seq Scan гэж гараад байсныг индекс нэмээд Index Scan болсон. Тэгвэл бүх баганад индекс нэмэх нь зөв үү?',
    answers: [{
      author: 'bilguun', after: 6, votes: ['oyunchimeg'],
      body: 'Индекс нь номын ард байдаг нэрийн хэлхээс шиг: утгыг эрэмбэлсэн мод (B-tree) тул хүснэгтийг бүтнээр нь гүйхгүйгээр O(log n)-д олно.\n\nГэхдээ бүх баганад нэмэх нь буруу:\n- INSERT, UPDATE бүрд индексүүдийг ч шинэчлэх тул бичилт удааширна.\n- Нэмэлт санах ой эзэлнэ.\n- Цөөн ялгаатай утгатай баганад (жишээ нь хүйс) planner индексийг ашиглахгүй байх нь элбэг.\n\nWHERE, JOIN, ORDER BY-д байнга орж буй баганад л нэмээрэй.',
    }],
  },
  // ------------------------------------------------------------ Веб аппликейшн
  {
    subject: 'web', author: 'nomin', ago: 16 * D,
    title: 'React-д useEffect хоёр удаа ажиллаад байна',
    body: 'Хоосон dependency массивтай useEffect дотор fetch хийхэд хүсэлт хоёр удаа явж байна. Яагаад ийм байна вэ?',
    answers: [{
      author: 'temuulen', after: 1, accepted: true, votes: ['nomin', 'khulan', 'enkhjin'],
      body: 'Энэ нь хөгжүүлэлтийн горимд React.StrictMode-ийн зориуд хийдэг зүйл: цэвэрлэгээ (cleanup) зөв бичигдсэн эсэхийг шалгахын тулд effect-ийг нэг удаа ажиллуулж, цэвэрлээд, дахин ажиллуулдаг. Production build дээр нэг л удаа ажиллана.\n\nStrictMode-ийг устгах хэрэггүй. Харин хуучин хүсэлтийг цуцалдаг болгоход хангалттай:\n\n```jsx\nuseEffect(() => {\n  const ctrl = new AbortController();\n  fetch(\'/api/questions\', { signal: ctrl.signal })\n    .then((r) => r.json())\n    .then(setQuestions)\n    .catch(() => {});\n  return () => ctrl.abort();\n}, []);\n```',
    }],
  },
  {
    subject: 'web', author: 'enkhjin', ago: 11 * D,
    title: 'CORS алдаа: No \'Access-Control-Allow-Origin\' header',
    body: 'React (localhost:5173)-ээс Express (localhost:3000) руу хүсэлт явуулахад хөтөч CORS алдаа өгөөд байна. Postman дээр зүгээр ажилладаг.',
    answers: [{
      author: 'bilguun', after: 2, accepted: true, votes: ['enkhjin', 'tuguldur'],
      body: 'Порт өөр бол хөтөч өөр origin гэж үздэг. Postman хөтөч биш тул CORS шалгадаггүй.\n\nХоёр шийдэл бий:\n\n1. Хөгжүүлэлтэд Vite-ийн proxy ашиглах. Тэгвэл хөтчийн хувьд нэг origin болно:\n\n```js\n// vite.config.js\nexport default {\n  server: { proxy: { \'/api\': \'http://localhost:3000\' } },\n};\n```\n\n2. Сервер дээр cors middleware нэмж, зөвшөөрөх origin-оо тодорхой заах:\n\n```js\napp.use(cors({ origin: \'http://localhost:5173\', credentials: true }));\n```\n\norigin: \'*\'-ийг cookie-тэй хамт ашиглаж болохгүйг анхаараарай.',
    }],
  },
  {
    subject: 'web', author: 'khulan', ago: 2 * D + 5,
    title: 'Express-д POST хүсэлтийн req.body хоосон ирээд байна',
    body: 'fetch-ээр JSON илгээхэд серверт req.body нь undefined гэж гарч байна.\n\n```js\nfetch(\'/api/notes\', { method: \'POST\', body: JSON.stringify({ text }) });\n```',
    answers: [{
      author: 'temuulen', after: 1, accepted: true, votes: ['khulan', 'enkhjin'],
      body: 'Хоёр зүйл дутуу байна:\n\n1. Сервер JSON задлах middleware-гүй байна:\n\n```js\napp.use(express.json());\n```\n\n2. Client талд Content-Type толгой заагаагүй тул сервер үүнийг JSON гэж танихгүй:\n\n```js\nfetch(\'/api/notes\', {\n  method: \'POST\',\n  headers: { \'Content-Type\': \'application/json\' },\n  body: JSON.stringify({ text }),\n});\n```',
    }],
    comments: [{ author: 'khulan', on: 0, after: 2, body: 'Content-Type-ийг огт мэдээгүй байжээ, одоо ажиллаж байна.' }],
  },
  {
    subject: 'web', author: 'tuguldur', ago: 6,
    title: 'Нэвтрэлтэд JWT эсвэл session cookie, аль нь аюулгүй вэ?',
    body: 'Хичээлийн төсөлд нэвтрэлт хийх гэж байна. Интернэтэд хоёулаа санал болгосон байна. Ялгаа нь юу вэ, аль нь энгийн бөгөөд аюулгүй вэ?',
    answers: [],
  },
  // ------------------------------------------------------------ Объект хандлагат программчлал
  {
    subject: 'oop', author: 'khulan', ago: 14 * D,
    title: 'Java-д abstract class-ийг interface-ээс хэзээ сонгох вэ?',
    body: 'Хоёулаа хэрэгжүүлээгүй метод агуулж болдог юм байна. Тэгвэл хэзээ алийг нь ашиглах вэ?',
    answers: [
      {
        author: 'nomin', after: 4, accepted: true, votes: ['khulan', 'enkhjin'],
        body: 'Энгийн дүрэм:\n\n- Interface: "юу хийж чадах вэ" гэсэн гэрээ. Огт хамааралгүй классууд ч хэрэгжүүлж болно, нэг класс олон interface хэрэгжүүлнэ. Жишээ: Comparable, Runnable.\n- Abstract class: "юу вэ" гэсэн нийтлэг суурь. Талбар (state), конструктор, нийтлэг кодыг хуваалцана, гэхдээ зөвхөн нэгээс удамшина.\n\nЖишээ нь Shape гэсэн abstract класс color талбар, нийтлэг метод агуулж болно. Харин Drawable interface-ийг Shape ч, Text ч хэрэгжүүлж болно.',
      },
      {
        author: 'bilguun', after: 10, votes: ['khulan'],
        body: 'Java 8-аас хойш interface-д default метод бичиж болдог болсон тул ялгаа багассан. Гэхдээ interface талбар буюу төлөв хадгалж чадахгүй гэдэг гол ялгаа хэвээр.',
      },
    ],
  },
  {
    subject: 'oop', author: 'enkhjin', anonymous: true, ago: 5 * D,
    title: 'Override ба overload-ийг андуураад байна',
    body: 'Хоёулаа ижил нэртэй метод бичих юм шиг санагдаж байна. Ялгааг нь жишээгээр тайлбарлаач.',
    answers: [{
      author: 'nomin', after: 2, accepted: true, votes: ['enkhjin', 'tuguldur', 'khulan'],
      body: 'Overload: нэг класс дотор ижил нэртэй ч өөр параметртэй метод. Аль нь дуудагдахыг хөрвүүлэх үед параметрээр нь шийднэ.\n\n```java\nint add(int a, int b) { return a + b; }\ndouble add(double a, double b) { return a + b; }\n```\n\nOverride: дэд класс эх классын яг ижил гарын үсэгтэй методыг дахин тодорхойлох. Аль нь дуудагдахыг ажиллах үед объектын жинхэнэ төрлөөр шийднэ.\n\n```java\nclass Animal { String sound() { return "..."; } }\nclass Dog extends Animal {\n    @Override String sound() { return "Хав"; }\n}\n```\n\n@Override тэмдэглэгээ бичвэл гарын үсгээ буруу бичихэд хөрвүүлэгч анхааруулна.',
    }],
  },
  // ------------------------------------------------------------ Программчлалын үндэс
  {
    subject: 'intro', author: 'khulan', ago: 13 * D,
    title: 'C дээр scanf-ийн дараа fgets алгасаад байна',
    body: 'Насаа scanf("%d")-ээр уншаад нэрээ fgets-ээр уншихаар нэр оруулах боломж өгөхгүй шууд алгасаж байна.',
    answers: [{
      author: 'temuulen', after: 3, accepted: true, votes: ['khulan', 'enkhjin'],
      body: 'scanf("%d") тоог уншаад Enter-ийн үлдээсэн \'\\n\' тэмдэгтийг буферт үлдээдэг. Дараагийн fgets тэр \'\\n\'-ийг хоосон мөр гэж уншаад шууд дуусна.\n\nЗасвар: scanf-ийн дараа мөрийн үлдэгдлийг цэвэрлэх:\n\n```c\nint age;\nchar name[50];\nscanf("%d", &age);\nint c;\nwhile ((c = getchar()) != \'\\n\' && c != EOF) { }\nfgets(name, sizeof name, stdin);\n```',
    }],
  },
  {
    subject: 'intro', author: 'enkhjin', ago: 8 * D,
    title: 'Pointer-ийг яагаад ашигладаг вэ? Энгийн жишээ хэрэгтэй',
    body: 'Хувьсагчийн хаягийг хадгалдаг гэдгийг ойлгосон ч яагаад хэрэгтэйг нь ойлгохгүй байна.',
    answers: [{
      author: 'nomin', after: 5, accepted: true, votes: ['enkhjin', 'khulan', 'tuguldur'],
      body: 'C-д функц аргументийн хуулбарыг авдаг. Тиймээс функц дотор хувьсагчийг өөрчлөхөд гадна талд нөлөөлөхгүй. Хаягийг нь дамжуулбал жинхэнэ хувьсагчийг өөрчилнө:\n\n```c\nvoid swap(int *a, int *b) {\n    int t = *a;\n    *a = *b;\n    *b = t;\n}\n\nint x = 1, y = 2;\nswap(&x, &y);   // одоо x = 2, y = 1\n```\n\nӨөр хэрэглээ: malloc-оор ажиллах үед санах ой үүсгэх, массивыг функцэд хуулахгүйгээр дамжуулах, linked list гэх мэт бүтэц барих.',
    }],
  },
  // ------------------------------------------------------------ Магадлал статистик
  {
    subject: 'prob', author: 'tuguldur', ago: 10 * D,
    title: 'Байесын томьёонд P(A|B), P(B|A) хоёрыг андуураад байна',
    body: 'Шинжилгээний бодлого: өвчин хүн амын 1%-д, шинжилгээ өвчтэй хүнд 99% эерэг, эрүүл хүнд 5% эерэг гардаг. Шинжилгээ эерэг гарсан хүн өвчтэй байх магадлал хэд вэ? Би 99% гэж бодсон чинь буруу гэсэн.',
    answers: [{
      author: 'oyunchimeg', after: 4, accepted: true, votes: ['tuguldur', 'temuulen', 'nomin'],
      body: '99% бол P(эерэг | өвчтэй). Асуулт бол урвуу нь: P(өвчтэй | эерэг).\n\nP(өвчтэй | эерэг) = P(эерэг | өвчтэй) · P(өвчтэй) / P(эерэг)\n\nP(эерэг) = 0.99 · 0.01 + 0.05 · 0.99 = 0.0099 + 0.0495 = 0.0594\n\nP(өвчтэй | эерэг) = 0.0099 / 0.0594 ≈ 0.167, ойролцоогоор 17%.\n\nЭрүүл хүн маш олон тул 5% худал эерэг нь жинхэнэ эерэгээс тав дахин олон гарч байна. 10 000 хүнээр төсөөлбөл илүү ойлгомжтой: 100 өвчтөнөөс 99 нь, 9 900 эрүүл хүнээс 495 нь эерэг гарна.',
    }],
  },
  {
    subject: 'prob', author: 'temuulen', ago: 3 * D,
    title: 'Түүврийн стандарт хазайлтыг яагаад n−1-д хуваадаг вэ?',
    body: 'Хүн амын хувьд n-д хуваадаг, түүврийн хувьд n−1. Энэ нэгийн ялгаа яагаад гардаг вэ?',
    answers: [{
      author: 'oyunchimeg', after: 8, votes: ['temuulen', 'tuguldur'],
      body: 'Түүврийн хазайлтыг жинхэнэ дунджаас биш түүврийн дунджаас тооцдог. Түүврийн дундаж өгөгдөлдөө хамгийн ойр цэг тул хазайлтын квадратуудын нийлбэр жинхэнээсээ бага гардаг. n−1-д хуваах нь энэ бууралтыг нөхөж, дунджаараа жинхэнэ дисперстэй тэнцүү болгодог (Бесселийн засвар).\n\nӨөрөөр хэлбэл: дундажийг тооцоход нэг эрх чөлөөний зэрэг "зарцуулсан" тул n−1 бие даасан мэдээлэл үлддэг.',
    }],
  },
  // ------------------------------------------------------------ Үйлдлийн системийн онол
  {
    subject: 'os', author: 'temuulen', ago: 12 * D + 8,
    title: 'Process ба thread-ийн ялгаа юу вэ?',
    body: 'Хоёулаа зэрэг ажиллах нэгж юм шиг байна. Хэзээ алийг нь ашиглах вэ?',
    answers: [{
      author: 'oyunchimeg', after: 6, accepted: true, votes: ['temuulen', 'nomin'],
      body: 'Process нь өөрийн гэсэн санах ойн орон зай, нээлттэй файлуудтай бие даасан програм. Нэг process унавал бусдад нөлөөлөхгүй, гэхдээ үүсгэх, хооронд нь мэдээлэл солилцох нь үнэтэй.\n\nThread нь нэг process доторх гүйцэтгэлийн урсгал. Нэг process-ийн thread-үүд санах ойгоо хуваалцдаг тул хурдан солилцох боловч зэрэг хандахад race condition гардаг тул түгжээ хэрэгтэй.\n\nЖишээ: Chrome таб бүрийг тусдаа process болгодог тул нэг таб унахад бусад нь ажилласаар байна. Харин тоглоом зураг дүрслэх, дуу тоглуулахыг нэг process-ийн өөр thread-үүдэд хийдэг.',
    }],
  },
  {
    subject: 'os', author: 'nomin', ago: 1 * D + 3,
    title: 'Deadlock үүсэх дөрвөн нөхцөл',
    body: 'Коффманы дөрвөн нөхцөлийг цээжилсэн ч жишээгээр ойлгомоор байна. Аль нэгийг нь эвдэхэд deadlock арилах уу?',
    answers: [{
      author: 'oyunchimeg', after: 4, votes: ['nomin'],
      body: 'Хоёр оюутан, нэг ном, нэг тэмдэглэл гэж төсөөлье. А ном барьчихаад тэмдэглэл хүлээж байна, Б тэмдэглэл барьчихаад ном хүлээж байна.\n\n1. Харилцан хасалт: ном нэг л хүнд байна.\n2. Барьж хүлээх: барьснаа тавилгүй өөр зүйл хүлээж байна.\n3. Булаахгүй: бусдын гараас булааж болохгүй.\n4. Цикл хүлээлт: А нь Б-г, Б нь А-г хүлээж байна.\n\nДөрвүүлээ зэрэг биелсэн үед л deadlock болно. Тиймээс нэгийг нь эвдэхэд хангалттай. Практикт ихэвчлэн 4-р нөхцөлийг эвддэг: бүх нөөцийг ижил дарааллаар (эхлээд ном, дараа нь тэмдэглэл) авдаг болгоно.',
    }],
  },
  // ------------------------------------------------------------ Шугаман алгебр
  {
    subject: 'linalg', author: 'sarnai', ago: 15 * D + 4,
    title: 'Матрицын тодорхойлогч 0 байвал юу гэсэн үг вэ?',
    body: 'Бодлогод det(A) = 0 гарвал систем шийдгүй гэж хэлсэн. Яагаад?',
    answers: [{
      author: 'munkherdene', after: 5, accepted: true, votes: ['sarnai', 'ariunzaya'],
      body: 'det(A) = 0 бол A-ийн баганууд шугаман хамааралтай, өөрөөр хэлбэл нэг багана бусдынхаа шугаман эвлүүлэг болно. Үүний үр дүнд:\n\n- A-д урвуу матриц байхгүй.\n- Ax = b систем цор ганц шийдгүй: b-ээс хамаараад огт шийдгүй, эсвэл төгсгөлгүй олон шийдтэй.\n\nГеометрийн утга: 2×2 матрицын тодорхойлогч нь баганын хоёр векторын үүсгэх параллелограммын талбай. 0 бол хоёр вектор нэг шулуун дээр хэвтэж, хавтгай шулуун болтлоо "хавтгайрсан" гэсэн үг.\n\nТиймээс "шийдгүй" биш "цор ганц шийдгүй" гэж хэлэх нь зөв.',
    }],
  },
  {
    subject: 'linalg', author: 'ariunzaya', ago: 7 * D,
    title: 'Хувийн утга, хувийн вектор ямар хэрэгтэй вэ?',
    body: 'Av = λv-г бодож сурсан ч яагаад үүнийг олдог юм бэ гэдгийг ойлгохгүй байна.',
    answers: [{
      author: 'munkherdene', after: 7, votes: ['ariunzaya', 'sarnai'],
      body: 'Матриц ихэнх векторыг эргүүлж, сунгадаг. Хувийн вектор бол чиглэлээ өөрчлөхгүй, зөвхөн λ дахин сунадаг онцгой вектор.\n\nХэрэглээ:\n- Матрицыг олон дахин үржүүлэх (Aⁿ)-д хамгийн том λ-тай чиглэл давамгайлна. Google-ийн PageRank үүн дээр тулгуурладаг.\n- Статистикийн PCA өгөгдлийн хамгийн их тархалттай чиглэлийг ковариацын матрицын хувийн вектороор олдог.\n- Физикт хэлбэлзлийн үндсэн давтамжууд хувийн утгууд байдаг.\n\n3Blue1Brown-ийн "Essence of linear algebra" цувралын 14-р хичээлийг үзэхийг зөвлөе.',
    }],
  },
  // ------------------------------------------------------------ Математик анализын үндэс 1
  {
    subject: 'calc', author: 'ariunzaya', ago: 9 * D + 6,
    title: 'lim(x→0) sin x / x = 1-ийг Лопиталын дүрэмгүйгээр яаж батлах вэ?',
    body: 'Багш Лопиталын дүрэм ашиглахыг хориглосон. Өөр арга байна уу?',
    answers: [{
      author: 'munkherdene', after: 3, accepted: true, votes: ['ariunzaya', 'sarnai'],
      body: 'Нэгж тойрог дээр 0 < x < π/2 өнцгийн хувьд гурван дүрсийн талбайг харьцуулна: дотоод гурвалжин ≤ салбар ≤ гадаад гурвалжин:\n\nsin x / 2 ≤ x / 2 ≤ tan x / 2\n\nsin x-д хуваагаад урвуулбал:\n\ncos x ≤ sin x / x ≤ 1\n\nx → 0 үед cos x → 1 тул хавчлагын (sandwich) теоремоор хязгаар нь 1. Сөрөг x-ийн хувьд sin x / x тэгш функц тул мөн адил.\n\nЛопиталын дүрэм уг хязгаарыг батлахад тойрог логик болдог: sin x-ийн уламжлалыг олоход яг энэ хязгаарыг ашигладаг. Тийм учраас багш хориглосон байх.',
    }],
  },
  {
    subject: 'calc', author: 'ariunzaya', ago: 9,
    title: 'Хэсэгчлэн интегралчлах аргыг хэзээ хэрэглэхээ яаж мэдэх вэ?',
    body: '∫x·eˣ dx мэтийг бодож чадаж байгаа ч шинэ бодлого дээр орлуулга эсвэл хэсэгчлэн интегралчлах алийг нь сонгохоо мэдэхгүй байна.',
    answers: [],
  },
  // ------------------------------------------------------------ Микро эдийн засаг
  {
    subject: 'micro', author: 'munkherdene', ago: 11 * D,
    title: 'Эрэлтийн үнийн мэдрэмж 1-ээс их бол үнэ өсөхөд орлого буурах уу?',
    body: 'Сонгон хичээлээр эдийн засаг үзэж байна. Мэдрэмжийн утга орлоготой яаж холбогддог вэ?',
    answers: [{
      author: 'sarnai', after: 6, accepted: true, votes: ['munkherdene', 'ariunzaya'],
      body: 'Тийм. Нийт орлого = үнэ × тоо хэмжээ. Мэдрэмж |E| > 1 (мэдрэмжтэй) бол үнэ 1% өсөхөд тоо хэмжээ 1%-иас их буурна, тиймээс орлого буурна.\n\n- |E| > 1: үнэ өсгөхөд орлого буурна, бууруулахад өснө.\n- |E| < 1 (мэдрэмжгүй): үнэ өсгөхөд орлого өснө. Жишээ нь түлш, эм.\n- |E| = 1: орлого өөрчлөгдөхгүй.\n\nЖишээ: үнэ 1000₮-өөс 1100₮ (+10%), борлуулалт 100-аас 80 (−20%) болбол |E| = 2, орлого 100 000₮-өөс 88 000₮ болж буурна.',
    }],
  },
  // ------------------------------------------------------------ Ерөнхий хими 1
  {
    subject: 'chem', author: 'ariunzaya', ago: 13 * D,
    title: 'Моль ба молийн массыг бодлогод хэрхэн хэрэглэх вэ?',
    body: '36 г ус хэдэн моль вэ гэх мэт бодлого дээр томьёогоо андуураад байна.',
    answers: [{
      author: 'erdenebat', after: 4, accepted: true, votes: ['ariunzaya'],
      body: 'Молийн масс (M) нь 1 моль бодисын масс, г/моль-оор. Үелэх системээс атомын массуудыг нэмж олно: H₂O = 2·1 + 16 = 18 г/моль.\n\nМолийн тоо n = m / M = 36 г / 18 г/моль = 2 моль.\n\nХэмжигдэхүүний нэгжээр шалгах нь андуурахаас сэргийлнэ: г ÷ (г/моль) = моль. Харин молекулын тоо хэрэгтэй бол Авогадрын тоогоор үржүүлнэ: 2 · 6.02·10²³ ≈ 1.2·10²⁴ молекул.',
    }],
  },
  // ------------------------------------------------------------ Ерөнхий физик
  {
    subject: 'phys', author: 'sarnai', ago: 3 * D + 10,
    title: 'Уян бус мөргөлдөөнд импульс хадгалагдаад энерги яагаад хадгалагдахгүй вэ?',
    body: '2 кг бие 3 м/с хурдтай, тайван байгаа 1 кг биетэй мөргөлдөөд наалдана. Хурдыг олсон ч кинетик энерги тэнцэхгүй байна.',
    answers: [{
      author: 'dulguun', after: 5, accepted: true, votes: ['sarnai', 'munkherdene'],
      body: 'Импульс: 2 · 3 + 1 · 0 = (2 + 1) · v тул v = 2 м/с. Энэ зөв.\n\nКинетик энерги: өмнө нь ½ · 2 · 3² = 9 Ж, дараа нь ½ · 3 · 2² = 6 Ж. 3 Ж "алдагдсан" нь алдаа биш: биес хэв гажих, дулаан, дуу болж хувирсан.\n\nНийт энерги хадгалагдана, харин кинетик энерги хадгалагдахгүй. Уян бус мөргөлдөөнд гадны хүчгүй тул импульс үргэлж хадгалагдана, кинетик энерги зөвхөн төгс уян мөргөлдөөнд л хадгалагдана.',
    }],
  },
];

// Хичээлийн материал: зөвхөн гадаад холбоос (файл оруулахгүй)
export const resources = [
  { subject: 'ds', author: 'anujin', ago: 18 * D, title: 'VisuAlgo: өгөгдлийн бүтцийн хөдөлгөөнт дүрслэл', url: 'https://visualgo.net/en', description: 'Stack, queue, BST, heap, hash table-ийн үйлдлийг алхам алхмаар харуулдаг.' },
  { subject: 'algo', author: 'anujin', ago: 10 * D, title: 'cp-algorithms: алгоритмын тайлбар', url: 'https://cp-algorithms.com/', description: 'Граф, динамик программчлал, тооны онолын алгоритмуудын тайлбар ба код.' },
  { subject: 'db', author: 'bilguun', ago: 17 * D, title: 'PostgreSQL-ийн албан ёсны заавар', url: 'https://www.postgresql.org/docs/current/tutorial.html', description: 'SELECT, JOIN, transaction-ийг жишээтэй тайлбарласан.' },
  { subject: 'web', author: 'temuulen', ago: 15 * D, title: 'React-ийн албан ёсны сурах материал', url: 'https://react.dev/learn', description: 'Component, state, effect-ийг эхнээс нь.' },
  { subject: 'web', author: 'bilguun', ago: 9 * D, title: 'MDN: JavaScript-ийн гарын авлага', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide', description: 'fetch, Promise, async/await-ийн найдвартай лавлах.' },
  { subject: 'intro', author: 'nomin', ago: 12 * D, title: 'Harvard CS50: программчлалын суурь хичээл', url: 'https://cs50.harvard.edu/x/', description: 'C хэлээр эхэлдэг, pointer, санах ойг сайн тайлбарладаг үнэгүй курс.' },
  { subject: 'prob', author: 'oyunchimeg', ago: 8 * D, title: 'Khan Academy: магадлал, статистик', url: 'https://www.khanacademy.org/math/statistics-probability', description: 'Нөхцөлт магадлал, Байесын теоремын видео хичээл, дасгал.' },
  { subject: 'linalg', author: 'munkherdene', ago: 14 * D, title: '3Blue1Brown: Essence of linear algebra', url: 'https://www.3blue1brown.com/topics/linear-algebra', description: 'Матриц, тодорхойлогч, хувийн векторын геометрийн утгыг дүрслэлээр.' },
];

// Хувийн мессеж: [илгээгч, хүлээн авагч, текст, хэдэн цагийн өмнө]
export const messages = [
  ['enkhjin', 'anujin', 'Сайн уу, Өгөгдлийн бүтцийн бие даалтын талаар асуух зүйл байна.', 2 * D + 3],
  ['anujin', 'enkhjin', 'Сайн уу! Асуугаарай, аль хэсэг дээр гацаад байна?', 2 * D + 2],
  ['enkhjin', 'anujin', 'BST-ийн устгах функц бичсэн ч хоёр хүүхэдтэй үед ажиллахгүй байна.', 2 * D + 2],
  ['anujin', 'enkhjin', 'Миний хариулсан асуултыг хараарай, inorder successor-оор солих хэрэгтэй. Кодоо явуулбал хамт харъя.', 2 * D + 1],
  ['khulan', 'temuulen', 'Express-ийн асуултад хариулсанд баярлалаа! Өөр нэг зүйл асууж болох уу?', 1 * D + 5],
  ['temuulen', 'khulan', 'Болно, асуугаарай 🙂', 1 * D + 4],
];

// Дараа унших гэж хадгалсан асуулт: [оюутан, асуултын индекс]
export const bookmarks = [['enkhjin', 6], ['enkhjin', 0], ['khulan', 10], ['tuguldur', 20], ['nomin', 18]];

// ---------------------------------------------------------------------------------------------
// Суралцахуйн мөчлөг (008): сэдэв, оролдлого, туслагчдын баталгаажуулалт, сорил, оролдлого.
// Өмнө контент орсон өгөгдлийн санд ч нэг удаа нэмэгдэнэ (seed-content.js-ийн seedLearning).
// Асуултыг гарчгаар нь олно.

// Туслах хичээл нэмэх: баталгаажуулалтад хариулагч, асуугчаас өөр хоёр туслагч хэрэгтэй
export const extraHelps = [['bilguun', 'ds'], ['temuulen', 'ds'], ['oyunchimeg', 'db'], ['nomin', 'web']];

// Хичээл бүрийн сэдэв ба тухайн сэдэвт хамаарах асуултууд
export const topics = [
  { subject: 'ds', name: 'Стек ба дараалал', questions: ['Stack ба queue-ийн ялгааг амьдралын жишээгээр тайлбарлана уу'] },
  { subject: 'ds', name: 'Холбоост жагсаалт', questions: ['Linked list-ийг массиваас хэзээ илүү гэж үзэх вэ?'] },
  { subject: 'ds', name: 'Мод', questions: ['Binary search tree-ээс хоёр хүүхэдтэй зангилааг хэрхэн устгах вэ?'] },
  { subject: 'ds', name: 'Эрэмбэлэлт', questions: ['Heap sort-ийн хугацааны үнэлгээ яагаад O(n log n) байдаг вэ?'] },
  { subject: 'db', name: 'JOIN', questions: ['LEFT JOIN ба INNER JOIN-ий ялгаа юу вэ?'] },
  { subject: 'db', name: 'Нормчлол', questions: ['3NF гэж юу вэ, заавал хүргэх ёстой юу?'] },
  { subject: 'db', name: 'Транзакц', questions: ['Transaction-ий ACID шинжийг энгийнээр тайлбарлаж өгөөч'] },
  { subject: 'db', name: 'Индекс', questions: ['Индекс нэмэхэд query яагаад хурдан болдог вэ? Сул тал бий юу?'] },
  { subject: 'web', name: 'React', questions: ['React-д useEffect хоёр удаа ажиллаад байна'] },
  { subject: 'web', name: 'HTTP ба CORS', questions: ["CORS алдаа: No 'Access-Control-Allow-Origin' header"] },
  { subject: 'web', name: 'Express', questions: ['Express-д POST хүсэлтийн req.body хоосон ирээд байна'] },
  { subject: 'web', name: 'Нэвтрэлт', questions: ['Нэвтрэлтэд JWT эсвэл session cookie, аль нь аюулгүй вэ?'] },
];

// Асуугчийн "Юуг оролдсон бэ" хэсэг
export const attempts = [
  ['Heap sort-ийн хугацааны үнэлгээ яагаад O(n log n) байдаг вэ?',
    'Heap үүсгэх нь O(n) гэдгийг уншсан. Дараа нь хамгийн их элементийг n удаа гаргаж, тус бүрд heapify хийхэд log n гэж бодсон ч хоёрыг хэрхэн нийлүүлж тооцохоо ойлгохгүй байна.'],
  ['Нэвтрэлтэд JWT эсвэл session cookie, аль нь аюулгүй вэ?',
    'JWT-г localStorage-д хадгалах жишээ олон байна. Гэхдээ XSS халдлагад хулгайлагдаж болно гэж уншсан. Session cookie-г httpOnly болговол яг юу өөрчлөгдөхийг ойлгохгүй байна.'],
];

// Баталгаажуулалт: [асуулт, хариултын индекс, туслагчид, хариултаас хойш хэдэн цагт]
export const verifications = [
  ['Stack ба queue-ийн ялгааг амьдралын жишээгээр тайлбарлана уу', 0, ['bilguun', 'temuulen'], 30],
  ['Linked list-ийг массиваас хэзээ илүү гэж үзэх вэ?', 0, ['bilguun', 'temuulen'], 20],
  ['LEFT JOIN ба INNER JOIN-ий ялгаа юу вэ?', 0, ['anujin', 'oyunchimeg'], 12],
  ["CORS алдаа: No 'Access-Control-Allow-Origin' header", 0, ['temuulen', 'nomin'], 10],
];

// Сорил: баталгаажсан хариултаас. attempts: [оюутан, сонгосон хувилбарын индекс] (эхний оролдлого)
export const quizzes = [
  {
    source: 'Stack ба queue-ийн ялгааг амьдралын жишээгээр тайлбарлана уу', answer: 0, author: 'khulan', ago: 9 * D,
    prompt: 'Хөтчийн “Буцах” товч өмнөх хуудсуудыг аль өгөгдлийн бүтцээр хадгалдаг вэ?',
    options: ['Stack (LIFO)', 'Queue (FIFO)', 'Heap', 'Hash table'],
    correct: 0,
    explanation: 'Хамгийн сүүлд үзсэн хуудас хамгийн түрүүнд буцаж нээгддэг. Сүүлд орсон нь эхэлж гарах нь stack-ийн LIFO зарчим. Queue бол эхэлж орсон нь эхэлж гарна.',
    attempts: [['enkhjin', 0], ['tuguldur', 0], ['nomin', 0], ['ariunzaya', 1], ['sarnai', 0], ['dulguun', 0]],
    helpful: ['enkhjin', 'nomin', 'ariunzaya'],
  },
  {
    source: 'Linked list-ийг массиваас хэзээ илүү гэж үзэх вэ?', answer: 0, author: 'tuguldur', ago: 8 * D,
    prompt: 'n элементтэй холбоост жагсаалтын i-р элементэд хандах хугацааны үнэлгээ хэд вэ?',
    options: ['O(n)', 'O(1)', 'O(log n)', 'O(n log n)'],
    correct: 0,
    explanation: 'Холбоост жагсаалтад элементүүд санах ойд дараалж байрладаггүй. i-р элементэд хүрэхийн тулд толгойгоос эхлэн нэг нэгээр нь дамжих тул хамгийн муу тохиолдолд n алхам буюу O(n) болно. O(1) бол массивын хувьд.',
    attempts: [['khulan', 1], ['enkhjin', 1], ['ariunzaya', 1], ['nomin', 0], ['sarnai', 2], ['temuulen', 0]],
    helpful: ['khulan', 'temuulen'],
  },
  {
    source: 'LEFT JOIN ба INNER JOIN-ий ялгаа юу вэ?', answer: 0, author: 'nomin', ago: 7 * D,
    prompt: 'Захиалга хийгээгүй хэрэглэгчдийг ч үр дүнд оруулж, хэрэглэгч бүрийн захиалгын тоог гаргахад аль JOIN-ийг хэрэглэх вэ?',
    options: ['users LEFT JOIN orders', 'users INNER JOIN orders', 'users CROSS JOIN orders', 'Аль ч JOIN ижил үр дүн өгнө'],
    correct: 0,
    explanation: 'INNER JOIN нь хоёр хүснэгтэд хоёуланд нь тохирох мөртэй хэрэглэгчийг л буцаана. LEFT JOIN нь зүүн талын бүх хэрэглэгчийг үлдээж, захиалгагүй бол NULL тавина. Дараа нь COUNT(orders.id) нь тэдэнд 0 гаргана.',
    attempts: [['tuguldur', 0], ['enkhjin', 1], ['khulan', 0], ['temuulen', 0], ['ariunzaya', 3]],
    helpful: ['tuguldur', 'khulan'],
  },
  {
    source: "CORS алдаа: No 'Access-Control-Allow-Origin' header", answer: 0, author: 'enkhjin', ago: 6 * D,
    prompt: 'React (localhost:5173)-ээс Express (localhost:3000) руу хүсэлт илгээхэд CORS алдаа гарлаа. Хаана засах вэ?',
    options: [
      'Сервер Access-Control-Allow-Origin толгойг буцаана (эсвэл Vite proxy ашиглана)',
      'fetch-д mode: “no-cors” нэмнэ',
      'Хөтчийн аюулгүй байдлын тохиргоог унтраана',
      'React-ийн портыг 3000 болгоно',
    ],
    correct: 0,
    explanation: 'CORS-ийг хөтөч шалгадаг ч зөвшөөрлийг сервер өгдөг. Сервер тухайн origin-ийг зөвшөөрсөн толгой буцаавал хөтөч хариуг уншуулна. mode: “no-cors” нь хариуг уншигдахгүй болгодог тул асуудлыг шийдэхгүй.',
    attempts: [['khulan', 1], ['nomin', 0], ['ariunzaya', 1], ['sarnai', 3], ['tuguldur', 0], ['temuulen', 0]],
    helpful: ['nomin', 'tuguldur'],
  },
];
