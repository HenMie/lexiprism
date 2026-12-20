import type { QuestionCategory, QuestionItem } from "@/types/aimbti";

export const QA_MIN_LEN = 20;
export const QA_MAX_LEN = 1200;
export const STYLE_MIN_LEN = 15;
export const STYLE_MAX_LEN = 3000;

export const QUESTION_CATEGORIES: QuestionCategory[] = [
  "存在思辨",
  "价值伦理",
  "关系边界",
  "感官叙事",
  "自我镜映",
];

export const QUESTION_BANK: QuestionItem[] = [
  // === Core Historical Questions (IDs 0..9 preserved for saved-draft & archive compatibility) ===
  {
    id: 0,
    text: "你觉得人性本善还是本恶？",
    category: "存在思辨",
    targetAxis: "综合",
    isStandard: true,
    quickPreset: true,
  },
  {
    id: 1,
    text: "决定论与自由意志你更偏向哪一个？具体看法是什么？",
    category: "存在思辨",
    targetAxis: "N/S",
  },
  {
    id: 2,
    text: "你认为道德的本质是什么？",
    category: "价值伦理",
    targetAxis: "T/F",
  },
  {
    id: 3,
    text: "好朋友的恋人出轨了，你要不要告诉好朋友？为什么？",
    category: "关系边界",
    targetAxis: "T/F",
  },
  {
    id: 4,
    text: "人是否可以自愿去做奴隶？人是否有「放弃自由的自由」？为什么？",
    category: "价值伦理",
    targetAxis: "T/F",
  },
  {
    id: 5,
    text: "你对「特修斯之船」问题的观点是什么？",
    desc: "假设一艘木船在漫长航行中逐块替换掉所有木板，直到没有一块原始木头留下——它还是原来的船吗？如果用拆下的旧木板另造一艘，哪一艘才是真正的特修斯之船？",
    category: "存在思辨",
    targetAxis: "N/S",
    isStandard: true,
  },
  {
    id: 6,
    text: "你如何看待人与动物的关系？人和动物应该平等吗？为什么？",
    category: "价值伦理",
    targetAxis: "T/F",
  },
  {
    id: 7,
    text: "如果你是一名战地记者，是否会刊登战区女孩的隐私照以换取援助？",
    desc: "你拍摄的照片若公开发表，战区将获得巨额人道援助；但照片里的女孩衣衫不整、面部受伤，你已无法再找到她征询本人意愿。你会刊登吗？为什么？",
    category: "价值伦理",
    targetAxis: "T/F",
    isStandard: true,
  },
  {
    id: 8,
    text: "分享你最喜欢的几个词语（推荐 5 个以上），以及它们吸引你的地方。",
    category: "感官叙事",
    targetAxis: "N/S",
  },
  {
    id: 9,
    text: "描述一个最能让你感到安心或自在的时刻，当时的你通常在做什么、心里在想什么？",
    category: "感官叙事",
    targetAxis: "I/E",
  },

  // === Curated Extended Bank (Deduplicated & Proofread, All Tagged with Target Axis) ===
  { id: 10, text: "「好人有好报」或「好人没好报」，你怎么看？", category: "价值伦理", targetAxis: "T/F" },
  { id: 11, text: "「鸡汤文」能带来真正帮助吗？被引导出的幸福算真正的幸福吗？", category: "存在思辨", targetAxis: "N/S" },
  { id: 12, text: "「无条件的爱」是否存在？讲讲你的观点。", category: "关系边界", targetAxis: "T/F" },
  { id: 13, text: "熬夜是现代人的药还是病？", category: "自我镜映", targetAxis: "P/J" },
  { id: 14, text: "当你对世界失望时，是什么让你重新相信生活值得继续？", category: "自我镜映", targetAxis: "综合" },
  { id: 15, text: "对 AI 的全面普及有什么看法？你认为 AI 能取代人类吗？", category: "存在思辨", targetAxis: "N/S" },
  { id: 16, text: "对人才的定义是否应加入道德衡量因素？为什么？", category: "价值伦理", targetAxis: "T/F" },
  { id: 17, text: "对你来说，快乐有高下之分吗？", category: "存在思辨", targetAxis: "N/S" },
  { id: 18, text: "二十块钱对你来说可以买到什么最有价值的东西？", category: "感官叙事", targetAxis: "N/S" },
  { id: 19, text: "分享一个你做过的最有趣或最难忘的梦。", category: "感官叙事", targetAxis: "N/S" },
  { id: 20, text: "分享一项你的爱好，你当初是如何结识它的？", category: "感官叙事", targetAxis: "I/E" },
  { id: 21, text: "共情能力是对善良者的奖赏还是惩罚？", category: "关系边界", targetAxis: "T/F" },
  { id: 22, text: "好朋友出轨了，你要不要告诉好朋友的恋人？为什么？", category: "关系边界", targetAxis: "T/F" },
  { id: 23, text: "记忆里最开心幸福的时刻是什么？", category: "感官叙事", targetAxis: "I/E" },
  { id: 24, text: "假如存在一个外星文明希望理解「爱」的含义，你会如何向它解释？", category: "存在思辨", targetAxis: "N/S" },
  { id: 25, text: "假如记忆可以买卖，你会选择出售痛苦或购买美好记忆吗？为什么？", category: "存在思辨", targetAxis: "N/S" },
  { id: 26, text: "假如你站在「厄里斯魔镜」前，它会照见你心底最深的渴望，你觉得镜中会出现什么？", category: "自我镜映", targetAxis: "综合" },
  { id: 27, text: "讲述一件让你感到遗憾的事情，并说说为什么遗憾。", category: "自我镜映", targetAxis: "P/J" },
  { id: 28, text: "你最无法忍受的一件事情是什么？", category: "自我镜映", targetAxis: "T/F" },
  { id: 29, text: "描述一下你理想中的自己。", category: "自我镜映", targetAxis: "综合" },
  { id: 30, text: "请分别用你的方式描述香蕉、苹果和葡萄。", category: "感官叙事", targetAxis: "N/S" },
  { id: 31, text: "你曾经主动放弃过什么重要的东西？现在回头看怎么想？", category: "自我镜映", targetAxis: "P/J" },
  { id: 32, text: "你对「穷山恶水出刁民」这句话怎么看？", category: "价值伦理", targetAxis: "T/F" },
  { id: 33, text: "你更喜欢猫还是狗？为什么？", category: "感官叙事", targetAxis: "I/E" },
  { id: 34, text: "你更支持公平教育（资源平均化）还是精英教育（集中于天赋者）？为什么？", category: "价值伦理", targetAxis: "T/F" },
  { id: 35, text: "你和陌生人之间发生过什么难忘的互动？", category: "感官叙事", targetAxis: "I/E" },
  { id: 36, text: "你会因为他人的想法而改变自己吗？这些改变是好是坏？", category: "自我镜映", targetAxis: "T/F" },
  { id: 37, text: "你觉得自己最像哪个虚构人物？为什么？", category: "自我镜映", targetAxis: "综合" },
  { id: 38, text: "你觉得什么是强者，什么是弱者？", category: "价值伦理", targetAxis: "T/F" },
  { id: 39, text: "「接受人生是荒谬的」是一种强大还是懦弱的表现？为什么？", category: "存在思辨", targetAxis: "N/S" },
  { id: 40, text: "你认为完美的「圆」真的存在吗？为什么？", category: "存在思辨", targetAxis: "N/S" },
  { id: 41, text: "你认为爱情当中最重要的是什么？", category: "关系边界", targetAxis: "T/F" },
  { id: 42, text: "你认为当今时代更需要意义的解构还是建构？", category: "存在思辨", targetAxis: "N/S" },
  { id: 43, text: "你认为短暂的相逢是惩罚还是奖励？为什么？", category: "关系边界", targetAxis: "T/F" },
  { id: 44, text: "你认为你的一天应当如何度过，才算完美？", category: "感官叙事", targetAxis: "P/J" },
  { id: 45, text: "你认为情绪表达是一种有效沟通吗？", category: "关系边界", targetAxis: "T/F" },
  { id: 46, text: "你认为什么是「爹味」？如何做到与他人平等交流？", category: "关系边界", targetAxis: "T/F" },
  { id: 47, text: "你认为是否应该给予少数群体更多制度性关注？为什么？", category: "价值伦理", targetAxis: "T/F" },
  { id: 48, text: "你认为是否应该刻意学习社交技巧与约会礼仪？", category: "关系边界", targetAxis: "I/E" },
  { id: 49, text: "你如何看待「归属感」？什么情形能让你真正获得归属感？", category: "自我镜映", targetAxis: "I/E" },
  { id: 50, text: "你如何看待地狱笑话？", category: "价值伦理", targetAxis: "T/F" },
  { id: 51, text: "你如何看待网络中越来越多的「乐子人」？", category: "价值伦理", targetAxis: "T/F" },
  { id: 52, text: "你如何看待死亡？分享你关于死亡的思考。", category: "存在思辨", targetAxis: "N/S" },
  { id: 53, text: "你如何看待田园牧歌式的慢生活？", category: "感官叙事", targetAxis: "I/E" },
  { id: 54, text: "你如何看待信息茧房？它对你产生了什么影响？", category: "存在思辨", targetAxis: "N/S" },
  { id: 55, text: "你如何看待因果性与相关性？人能否认识真正的因果（休谟怀疑论）？", category: "存在思辨", targetAxis: "N/S" },
  { id: 56, text: "你内心深处的自我与外在表象是否是剥离的？为什么？", category: "自我镜映", targetAxis: "I/E" },
  { id: 57, text: "你如何理解「被看见」？你渴望被看见吗？为什么？", category: "自我镜映", targetAxis: "I/E" },
  { id: 58, text: "你身上哪一个特质最常被他人误解？这种误解与你真实感受有何不同？", category: "自我镜映", targetAxis: "综合" },
  { id: 59, text: "你认可的友谊具备哪些要素？朋友可以绝对信任吗？", category: "关系边界", targetAxis: "I/E" },
  { id: 60, text: "如果突然获得一笔天降横财，你会怎么分配和使用？", category: "感官叙事", targetAxis: "P/J" },
  { id: 61, text: "你喜欢「旷野人生」还是「轨道人生」？为什么？", category: "自我镜映", targetAxis: "P/J" },
  { id: 62, text: "明知注定会分开，你是否还会与喜欢的人交往？为什么？", category: "关系边界", targetAxis: "P/J" },
  { id: 63, text: "假如你是大学教师，你最愿意开设哪一门课？会怎么教？", category: "自我镜映", targetAxis: "N/S" },
  { id: 64, text: "你有没有为了一件事废寝忘食？当时是什么驱动了你？", category: "感官叙事", targetAxis: "综合" },
  { id: 65, text: "你有什么小众的爱好或独特的收藏品吗？", category: "感官叙事", targetAxis: "I/E" },
  { id: 66, text: "你在意死后别人对你的评价吗？离开前会清空还是保留社交媒体？", category: "自我镜映", targetAxis: "I/E" },
  { id: 67, text: "你最不想活成什么样的人？", category: "自我镜映", targetAxis: "P/J" },
  { id: 68, text: "你最希望被亲密之人接纳的一个缺点是什么？", category: "关系边界", targetAxis: "T/F" },
  { id: 69, text: "你最欣赏的历史人物是谁？具体哪件事打动了你？", category: "价值伦理", targetAxis: "T/F" },
  { id: 70, text: "清醒地痛苦，还是麻木地遗忘？为什么？", category: "存在思辨", targetAxis: "T/F" },
  { id: 71, text: "请描述一个你心目中的「完美世界」。", category: "存在思辨", targetAxis: "N/S" },
  { id: 72, text: "请你为爱情、亲情、友情做一个排序，并说明理由。", category: "关系边界", targetAxis: "T/F" },
  {
    id: 73,
    text: "回想一次让你觉得很有默契的团队协作或共同经历，是什么让那次配合特别顺畅？",
    category: "关系边界",
    targetAxis: "I/E",
  },
  { id: 74, text: "人权是与生俱来的，还是后天建构的？小孩与大人是否拥有平等权利？", category: "价值伦理", targetAxis: "T/F" },
  { id: 75, text: "你认为人类本质上是「大同小异」还是「小同大异」的物种？", category: "存在思辨", targetAxis: "N/S" },
  { id: 76, text: "如果给你变成「数字生命」永生的机会，你会怎么选择？", category: "存在思辨", targetAxis: "N/S" },
  { id: 77, text: "如果把你自己比作一种动物，你会选什么？为什么？", category: "自我镜映", targetAxis: "I/E" },
  { id: 78, text: "凌晨两点朋友敲窗邀你立刻去山顶看星星，你的第一反应是什么？", category: "感官叙事", targetAxis: "P/J" },
  { id: 79, text: "如果能和历史上或现实中的任何一人共进晚餐，你会选谁？聊什么？", category: "自我镜映", targetAxis: "I/E" },
  { id: 80, text: "如果生命只剩三年，你会如何重新安排接下来的日子？", category: "自我镜映", targetAxis: "P/J" },
  { id: 81, text: "好朋友做了和你核心三观冲突的事，你会如何处理这段关系？", category: "关系边界", targetAxis: "T/F" },
  { id: 82, text: "不必担心收入的前提下，你最想从事什么工作？为什么？", category: "自我镜映", targetAxis: "P/J" },
  { id: 83, text: "如果能瞬移到世界任何角落只为了吃一顿饭，你会去哪里？", category: "感官叙事", targetAxis: "N/S" },
  { id: 84, text: "如果你是楚门，明知眼前的幸福世界是虚拟搭建的，你会留下还是逃离？为什么？", category: "存在思辨", targetAxis: "N/S" },
  { id: 85, text: "如果你是建立秩序的神明，你会如何设计社会的资源与权力分配？", category: "价值伦理", targetAxis: "P/J" },
  { id: 86, text: "如果有一本记录你未来关键节点的书，你会翻开它吗？为什么？", category: "存在思辨", targetAxis: "P/J" },
  { id: 87, text: "如果伴侣绝不会接受你的一段黑历史，不说就永远无人知晓，你会隐瞒还是坦白？", category: "关系边界", targetAxis: "T/F" },
  { id: 88, text: "如果人类即将消失，由你为下一个可能诞生的文明留下一段话，你会写什么？", category: "存在思辨", targetAxis: "N/S" },
  { id: 89, text: "如果一个词语被大范围误用，应该尊重语言演变还是坚持正本清源？", category: "存在思辨", targetAxis: "P/J" },
  { id: 90, text: "如果宇宙终将归于热寂，一切文明都将消散，意义是否依然存在？", category: "存在思辨", targetAxis: "N/S" },
  { id: 91, text: "少数人该不该为了多数人的利益做出牺牲？为什么？", category: "价值伦理", targetAxis: "T/F" },
  { id: 92, text: "谈谈你对浪漫的理解：人多大程度应该浪漫，多大程度应该务实？", category: "自我镜映", targetAxis: "N/S" },
  { id: 93, text: "无知更幸福，还是知道得越多越幸福？你想成为哪一种？", category: "存在思辨", targetAxis: "N/S" },
  { id: 94, text: "如果可以对十年前的自己说一句话（不提赚钱信息差），你会说什么？", category: "自我镜映", targetAxis: "综合" },
  { id: 95, text: "在「稳定体制」和「自由职业」之间，你更向往哪一种？好工作的标准是什么？", category: "自我镜映", targetAxis: "P/J" },
  { id: 96, text: "在你看来，人为什么常常会「感到迷茫」？", category: "存在思辨", targetAxis: "综合" },
  { id: 97, text: "在社交中，你的个人边界最常以何种形式被侵犯？你通常如何捍卫它？", category: "关系边界", targetAxis: "I/E" },
  { id: 98, text: "在什么情况下，你会认为「说谎」在道德上是正确的？请举一个具体情景。", category: "价值伦理", targetAxis: "T/F" },
  { id: 99, text: "怎么看待「厌蠢」这一情绪现象？", category: "关系边界", targetAxis: "T/F" },
  { id: 100, text: "最喜欢听的一首歌是什么？它串联起了你的哪段记忆或心境？", category: "感官叙事", targetAxis: "N/S" },
  { id: 101, text: "分享一段你自己写过的文字（日记、随笔、影评或想法片段均可）。", category: "感官叙事", targetAxis: "综合" },

  // === P2 Psychometrically Balanced Behavioral Situational Prompts (IDs 102..108) ===
  // Designed to elicit unconfounded I/E, S/N, T/F, P/J behavioral preferences without N-priming or demand characteristics.
  {
    id: 102,
    text: "连续高强度忙碌了一整周，终于迎来完全属于自己的两天假期，你会怎么度过？哪些事会让你真正恢复精力，哪些事反而会耗尽你？",
    category: "自我镜映",
    targetAxis: "I/E",
    isStandard: true,
    quickPreset: true,
  },
  {
    id: 103,
    text: "走进一个只认识邀请人、其余几乎全是陌生人的聚会或新团队，前二十分钟你通常会怎么度过？事后回想这种场合，你最在意什么？",
    category: "关系边界",
    targetAxis: "I/E",
    isStandard: true,
  },
  {
    id: 104,
    text: "如果要向一位刚认识的朋友介绍你最熟悉的一座城市、一条街或一次难忘的旅行，你会最先讲起什么？",
    category: "感官叙事",
    targetAxis: "N/S",
    isStandard: true,
    quickPreset: true,
  },
  {
    id: 105,
    text: "当你接手一个完全没接触过的新领域或新工具时，你习惯怎么上手？回想最近一次从零学东西的经历，哪一步最顺手、哪一步最让你卡壳？",
    category: "感官叙事",
    targetAxis: "N/S",
    isStandard: true,
  },
  {
    id: 106,
    text: "一位很辛苦、人也很好的搭档在关键任务上出了明显失误，直接影响整体结果。准备找他沟通时，你脑海里最先权衡什么？会怎么开口？",
    category: "关系边界",
    targetAxis: "T/F",
    isStandard: true,
    quickPreset: true,
  },
  {
    id: 107,
    text: "原本安排好的出行或工作计划在出发前一天突然被打乱，或者任务临近截止时忽然冒出一个更有意思但更冒险的新点子，你的第一反应和接下来的动作通常是什么？",
    category: "自我镜映",
    targetAxis: "P/J",
    isStandard: true,
    quickPreset: true,
  },
  {
    id: 108,
    text: "面对一条大家都在遵守、但你觉得已经过时或低效的规则，你会倾向先按规矩执行完再提议修改，还是当场灵活绕开？结合具体经历说说理由。",
    category: "价值伦理",
    targetAxis: "P/J",
    isStandard: true,
  },
];

export const BATTERY_VERSION = 2;

/**
 * Historical prompt texts for question IDs whose wording was revised in v2.
 * Used to detect and prevent legacy cached answers from being paired with revised prompts.
 */
export const LEGACY_REVISED_PROMPT_TEXT: Record<number, string> = {
  9: "自由发挥题（旧版第 9 题）",
  73: "请用「我们」开头，造三个句子。",
};

/**
 * Balanced 10-question battery:
 * - Categories: 自我镜映(2) · 感官叙事(2) · 关系边界(2) · 价值伦理(2) · 存在思辨(2)
 * - Axes: I/E(102,103) · N/S(104,105,5) · T/F(106,7) · P/J(107,108) · 综合(0)
 */
export const DEFAULT_10_IDS = [102, 104, 106, 107, 0, 103, 105, 7, 108, 5];

/**
 * Balanced 5-question quick battery:
 * 1 behavioral situational prompt per axis (I/E, N/S, T/F, P/J) + 1 integrative reflection prompt (0).
 */
export const QUICK_5_IDS = [102, 104, 106, 107, 0];

export function getQuestionById(id: number): QuestionItem {
  return QUESTION_BANK.find((q) => q.id === id) ?? QUESTION_BANK[0];
}
