# CODENAMES – LIBYA EDITION

Game Design Document · Software Architecture · Development Roadmap · v1.0

> **قرارات لاحقة للوثيقة (30 ديسمبر 2026)، وهي المعتمدة عند التعارض:**
>
> - GitHub Pages فقط، بلا خادم. اللعب بين أصدقاء، فتُخفى الألوان على الشاشة ولا تُحجب عن الجهاز. هذا يحل محل كل ما يشترط خادمًا في الأقسام 3 و5 و6 و11 والاختبار 15.
> - الجميع يلعب من الهاتف، فالتصميم للهاتف أولًا.
> - البطاقة المكشوفة تعرض الزخرفة التي أرسلها إياد بلون فريقها، لا رسمة مرتبطة بالكلمة. هذا يحل محل ما ورد عن الرسومات في 2.4 و8.
> - لا توجد قائمة غرف عامة لأنها تحتاج خادمًا. الدخول بالرمز أو الرابط، مع قفل وكلمة مرور يطبّقهما كل هاتف على نفسه.

## 1. تعريف المشروع

لعبة جماعية مستوحاة من Codenames الأصلية، تدعم اللعب عبر غرف متعددة اللاعبين، مع إمكانية اختيار فريقين أو ثلاثة فرق.

**الاختلافات الأساسية عن النسخة الأصلية:**

- دعم ثلاثة فرق.
- إضافة بطاقتين سوداوين في وضع الفرق الثلاثة.
- استمرار الفريق الخاسر بسبب Assassin في مشاهدة المباراة.
- هوية بصرية ليبية.
- صور رمزية قابلة للتغيير للاعبين.
- رسومات كرتونية تظهر عند كشف البطاقات.

**ما لا نريد تغييره:** آلية التلميحات، التخمين، عدد المحاولات، تناوب الأدوار، وقواعد الفوز الأساسية.

## 2. قواعد اللعبة بالتفصيل

### 2.1 توزيع البطاقات

| نوع البطاقة | فريقان | 3 فرق |
| --- | --- | --- |
| الأحمر | 9 | 9 |
| الأزرق | 8 | 8 |
| الأخضر | — | 8 |
| محايدة | 7 | 9 |
| Assassin | 1 | 2 |
| الإجمالي | 25 | 36 |
| حجم الشبكة | 5×5 | 6×6 |

الفريق الأول يبدأ ويحصل على بطاقة إضافية.

### 2.2 نظام التلميحات

الـ Spymaster يقدم كلمة واحدة ورقماً. مثال: بحر – 2.

يستطيع الفريق إجراء 3 اختيارات كحد أقصى، أي الرقم + محاولة إضافية.

- يستطيع الفريق التوقف متى شاء.
- الاختيار الصحيح يسمح بالاستمرار.
- الاختيار المحايد ينهي الدور.
- اختيار بطاقة منافس ينهي الدور ويحتسب الكشف لصالح مالك البطاقة.
- اختيار Assassin يؤدي إلى الخسارة وفق نظام الفرق.

### 2.3 قواعد Assassin

**فريقان:** اختيار البطاقة السوداء يعني خسارة المباراة مباشرة.

**ثلاثة فرق:**

- أول فريق يختار بطاقة سوداء يُستبعد.
- يستمر الفريقان الآخران.
- إذا اختار فريق آخر البطاقة السوداء الثانية، يخسر ويُعلن الفريق المتبقي فائزاً.

الفريق المستبعد:

- يبقى داخل الغرفة.
- يشاهد المباراة بصورة طبيعية.
- يحتفظ الـ Spymaster بإمكانية مشاهدة الخريطة السرية.
- بقية الأعضاء يشاهدون اللوحة دون صلاحية تقديم التلميحات أو الاختيار.
- لا يستطيع أي لاعب من الفريق المستبعد التدخل في المباراة.

### 2.4 كشف البطاقات

**الكشف أثناء المباراة:** عند اختيار أي بطاقة، تظهر هويتها ولونها مباشرة لجميع اللاعبين.

**الكشف النهائي:** عند فوز أحد الفرق، تُكشف جميع البطاقات التي لم يتم اختيارها بعد، وتظهر خريطة التوزيع كاملة.

كل بطاقة مكشوفة تعرض رسماً كرتونياً عشوائياً مناسباً لكلمتها.

## 3. بنية المشروع (Project Architecture)

هذه هي البنية المقترحة. يجب على Claude أولاً فحص المشروع الموجود، والمحافظة على تقنياته الحالية، ثم تكييف هذه البنية معها بدلاً من فرض إعادة بناء غير ضرورية.

```
codenames-libya/
├── public/
│   ├── assets/
│   │   ├── leaders/ (omar-mukhtar, idris-senussi, gaddafi)
│   │   ├── avatars/
│   │   ├── card-illustrations/
│   │   ├── backgrounds/
│   │   ├── textures/
│   │   └── sounds/
│   └── favicon/
├── src/
│   ├── app/
│   │   ├── pages/ (Home, Lobby, Game, Results)
│   │   ├── routes/
│   │   └── providers/
│   ├── components/
│   │   ├── game-board/ (GameBoard, GameCard, CardReveal, CardGrid)
│   │   ├── teams/ (TeamPanel, TeamMembers, SpymasterPanel, PlayerAvatar)
│   │   ├── lobby/ (RoomSettings, TeamSelection, PlayerList)
│   │   ├── game-log/
│   │   ├── clue-input/
│   │   ├── settings/
│   │   └── common/
│   ├── game-engine/ (GameManager, CardGenerator, TeamManager, TurnManager, ClueManager,
│   │                 GuessManager, AssassinManager, VictoryManager, GameStateManager)
│   ├── services/ (room-service, player-service, realtime-service, persistence-service)
│   ├── hooks/
│   ├── stores/
│   ├── types/
│   ├── utils/
│   └── styles/
├── server/ (game-authority, room-manager, realtime-events, validation, security)
├── tests/ (unit, integration, multiplayer)
└── README.md
```

هذه بنية منطقية مقترحة وليست مطالبة بإنشاء كل هذه الملفات فوراً. يمكن دمج بعض الوحدات إذا كانت صغيرة، لكن يجب المحافظة على الفصل بين المسؤوليات.

## 4. وظيفة الأنظمة الرئيسية

| النظام | المسؤولية |
| --- | --- |
| GameManager | إدارة دورة حياة المباراة |
| CardGenerator | إنشاء اللوحة وتوزيع البطاقات |
| TeamManager | إدارة الفرق واللاعبين |
| TurnManager | ترتيب الأدوار |
| ClueManager | إدارة التلميحات |
| GuessManager | التحقق من الاختيارات |
| AssassinManager | استبعاد الفريق الخاسر |
| VictoryManager | تحديد الفائز |
| GameStateManager | إدارة حالة المباراة |
| RoomManager | إدارة الغرف والانضمام والخروج |

### العلاقة بين الأنظمة

```mermaid
graph TD
  GM[Game Manager] --> CG[Card Generator]
  GM --> TM[Team Manager]
  GM --> TU[Turn Manager]
  TU --> CM[Clue Manager] --> GU[Guess Manager] --> CR{Card Result}
  CR -->|Own Card| GU
  CR -->|Neutral| TU
  CR -->|Opponent Card| TU
  CR -->|Assassin| AM[Assassin Manager] --> EL[Eliminate Team] --> RT{Remaining Teams}
  RT -->|More than one| TU
  RT -->|One Team| VM[Victory Manager] --> FR[Final Reveal]
```

## 5. نموذج بيانات المباراة (Game Data Model)

يجب اعتماد نموذج بيانات واضح ومركزي. مثال توضيحي:

```ts
type TeamColor = "red" | "blue" | "green";
type CardType = "red" | "blue" | "green" | "neutral" | "assassin";
type PlayerRole = "spymaster" | "operative";

interface Player {
  id: string;
  name: string;
  avatar: string;
  teamId: string;
  role: PlayerRole;
  connected: boolean;
}

interface Team {
  id: string;
  color: TeamColor;
  name: string;
  spymasterId: string;
  memberIds: string[];
  eliminated: boolean;
  remainingCards: number;
}

interface GameCard {
  id: string;
  word: string;
  type: CardType;
  revealed: boolean;
  illustration?: string;
}

interface GameState {
  roomId: string;
  status: "waiting" | "playing" | "finished";
  teamCount: 2 | 3;
  teams: Team[];
  cards: GameCard[];
  activeTeamId: string;
  currentClue: { word: string; number: number } | null;
  guessesRemaining: number;
  winnerTeamId: string | null;
}
```

هذا نموذج مبدئي، ويجب أن تُفصل بيانات الخريطة السرية عن البيانات العامة التي تصل إلى اللاعبين.

## 6. نظام صلاحيات اللاعبين

| الصلاحية | Spymaster | Operative |
| --- | --- | --- |
| مشاهدة خريطة البطاقات | نعم | لا |
| تقديم التلميح | نعم | لا |
| اختيار البطاقات | لا | نعم |
| مشاهدة البطاقات المكشوفة | نعم | نعم |
| مشاهدة سجل المباراة | نعم | نعم |

عند استبعاد الفريق:

- Spymaster: يحتفظ بمشاهدة الخريطة السرية فقط.
- Operatives: مشاهدة عادية دون تفاعل.
- جميع اللاعبين: لا يمكنهم المشاركة في الأدوار المتبقية.

يجب فرض الصلاحيات على الخادم أيضاً.

## 7. إعدادات اللعبة

**Team Settings**

- عدد الفرق: 2 أو 3.
- السماح بتغيير الفرق.
- تحديد قائد كل فريق.
- الحد الأقصى لأعضاء الفريق.
- تحديد الفريق الذي يبدأ.

**Gameplay Settings**

- تشغيل المؤقت أو إيقافه.
- مدة التلميح.
- إعادة المباراة.
- إنهاء المباراة.
- إدارة صلاحيات اللاعبين.

**Room Settings**

- غرفة عامة أو خاصة.
- كلمة مرور.
- قفل الغرفة.
- طرد لاعب.
- السماح بالانضمام أثناء الانتظار.

يجب ألا تسمح الإعدادات بتغيير قواعد توزيع البطاقات الأساسية بطريقة تكسر توازن اللعبة.

## 8. التصميم وتجربة المستخدم

### تخطيط شاشة المباراة

- أعلى الشاشة: بطاقات الفرق الثلاثة.
- وسط الشاشة: شبكة البطاقات.
- اليسار: Game Log.
- الجانب الأيمن: الدور الحالي والتلميح.
- أعلى اليمين: إعدادات اللعبة.

### بطاقات الفرق

كل بطاقة تحتوي على:

- صورة القائد الليبي المظللة.
- اسم الفريق.
- قسم Spymaster.
- قسم Field Operatives.
- أسماء اللاعبين وصورهم الرمزية.
- عدد البطاقات المتبقية.
- مؤشر الفريق النشط.

### نظام الرسومات

عند كشف البطاقة:

- تظهر رسمة كرتونية عشوائية مرتبطة بالكلمة.
- يتم استخدام نمط فني موحد.
- لا تتغير ملكية البطاقة بسبب تغيير الرسمة.
- لا تُستخدم صور نسائية.

## 9. مراحل التطوير (Development Roadmap)

| المرحلة | العمل | الأولوية |
| --- | --- | --- |
| 1 | فحص المشروع الحالي وفهم بنيته | أساسية |
| 2 | تثبيت قواعد اللعبة الأصلية | أساسية |
| 3 | نظام الغرف واللاعبين | أساسية |
| 4 | نظام الفريقين | أساسية |
| 5 | نظام ثلاثة فرق | أساسية |
| 6 | Assassin واستبعاد الفرق | أساسية |
| 7 | إعدادات المشرف | عالية |
| 8 | الواجهة والهوية الليبية | عالية |
| 9 | الرسومات والـ Avatars | عالية |
| 10 | الاختبارات والتحسين | أساسية |

## 10. اختبارات قبول المشروع

لا تعتبر اللعبة مكتملة حتى تنجح الاختبارات التالية:

1. إنشاء مباراة بفريقين وتوزيع 25 بطاقة بصورة صحيحة.
2. إنشاء مباراة بثلاثة فرق وتوزيع 36 بطاقة بصورة صحيحة.
3. التأكد من حصول الفريق الأول على بطاقة إضافية.
4. عدم السماح بالاختيار خارج الدور.
5. إنهاء الدور عند اختيار بطاقة محايدة.
6. احتساب بطاقة الفريق المنافس لصالح مالكها.
7. خسارة الفريق الذي يختار Assassin.
8. استمرار الفريق المستبعد بالمشاهدة.
9. احتفاظ Spymaster المستبعد بالخريطة السرية.
10. عدم قدرة أعضاء الفريق المستبعد على التفاعل.
11. استمرار المباراة بين الفرق المتبقية.
12. إعلان الفائز عند استكمال بطاقاته أو استبعاد المنافسين.
13. كشف جميع البطاقات المتبقية بعد انتهاء المباراة.
14. اختبار تبديل الفرق وفق إعدادات المشرف.
15. التأكد من عدم تسرب بيانات البطاقات السرية.

## 11. تعليمات التنفيذ إلى Claude Code

Before writing or modifying code:

1. Inspect the complete existing repository.
2. Identify the current framework, libraries, database, realtime infrastructure and architecture.
3. Read existing documentation and project conventions.
4. Identify existing reusable components.
5. Do not replace working functionality unnecessarily.

### Architecture Requirements

- Keep game rules separate from UI components.
- Keep game state authoritative on the server.
- Separate public game state from secret card data.
- Use a scalable team system supporting 2 and 3 teams.
- Avoid hardcoding team-specific logic.
- Keep room management independent from game logic.
- Make the game engine testable independently.

### Implementation Strategy

Implement incrementally. Do not attempt to build the entire game in one large operation.

For each phase:

- Explain the implementation plan.
- Identify affected files.
- Implement the smallest complete unit.
- Test the implementation.
- Report changed files and test results.
- Wait for approval before proceeding to the next major phase.

### Important Restrictions

- Preserve original Codenames gameplay rules.
- Do not expose secret card ownership to operatives.
- Do not remove eliminated players from the room.
- Do not allow eliminated teams to interact.
- Do not reveal unrevealed cards before victory.
- Do not introduce unnecessary libraries.
- Do not create duplicate systems.
- Do not redesign existing working architecture without a clear technical reason.

## 12. نقطة البداية الفعلية

لا أريد أن يبدأ Claude بتصميم الواجهة أو إنشاء عشرات الملفات مباشرة. **أول مهمة يجب إعطاؤها له هي تحليل المشروع الحالي.**

الترتيب الصحيح:

1. قراءة ملفات المشروع.
2. فهم التقنيات المستخدمة.
3. تحديد بنية المشروع الحالية.
4. تحديد ما هو جاهز وما هو ناقص.
5. تقديم خطة تعديل تتوافق مع المشروع الحالي.
6. البدء في تنفيذ Game Engine واختبار قواعد اللعب.
7. الانتقال إلى الواجهة والهوية البصرية.

**القاعدة الأهم:** هذه الوثيقة تحدد ما يجب أن تكون عليه اللعبة، أما طريقة دمجها في المشروع فيجب أن يحددها Claude بعد فحص الكود الموجود، وليس عن طريق افتراض بنية تقنية جديدة.
