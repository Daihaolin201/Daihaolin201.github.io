// Project write-ups for the home page (ProjectShowcase.astro) and the CV page. Classification lives in projects.ts.
import { toolUrl, type Language } from './siteTools.ts';

export type ProjectPhoto = {
  src: string; width: number; height: number; alt: string; caption: string; focus?: 'award' | 'team' | 'top' | 'upper';
};

export type Project = {
  id: string; title: string; context: string; date: string; award?: string; role?: string; blurb: string; part?: string;
  steps: [string, string][]; facts: string[]; stack: string[]; links: { href: string; label: string }[];
  photos?: ProjectPhoto[];
  game: { title: string; goal: string }; caption: string; labels: string[];
};

export function projectContent(lang: Language): Project[] {
  const zh = lang === 'zh';
  const t = (en: string, cn: string) => (zh ? cn : en);
  const mona = toolUrl('pid', lang) + '?scenario=mona&payload=0.5&compare=1&kp=8&ki=1&kd=4';
  return [
  {
    id: 'huawei-arena-2026', title: t('Stress or Sweat? Wrist PPG classification', '是压力，还是运动？腕部 PPG 状态分类'),
    context: t('Huawei Finland Tech Arena 2026, Helsinki (Team New Bee)', 'Huawei Finland Tech Arena 2026，赫尔辛基（Team New Bee）'), date: t('Dec. 2026', '2026.12'),
    award: t('First Prize (1st of 205 teams)', '一等奖（205 支队伍第 1 名）'),
    blurb: t("Classifies rest, mental stress and exercise from wristband optical pulse (PPG), skin conductance and skin temperature without an accelerometer. Built with Yizhen Bi as Team New Bee and deployed end to end on an STM32F407 microcontroller within 30 s look-ahead and 1 MiB flash limits (1.33% CPU load, 83/100 leaderboard score), winning First Prize (1st of 205 teams, €6,000) in Helsinki.", "在无加速度计条件下，基于手环光学脉搏波（PPG）、皮肤电导与皮肤温度区分静息、心理压力与运动。与 Yizhen Bi 组成 Team New Bee 完成全流程开发，完整管线部署于 STM32F407 微控制器，满足 ≤30 s 前瞻与 ≤1 MiB 闪存约束（片上 CPU 负载 1.33%，公开榜得分 83/100），获赫尔辛基现场决赛一等奖（205 支队伍第 1 名，奖金 €6,000）。"),
    steps: [
      [t("Sensing & baseline", "传感与基线"), t("Extracts causal physiological features from 64 Hz optical pulse morphology, skin conductance responses, skin temperature and optical motion rhythm, normalised online against a wearer-specific baseline without pre-calibration.", "从 64 Hz 光学脉搏波形、皮肤电反应、皮肤温度及光学运动节律提取因果生理特征，并在佩戴过程中在线学习个人基线，无需预先校准。")],
      [t("Two-view inference", "双视图推理"), t("Fuses a context view (decision trees and a small MLP) with 4-bit temporal convolutional networks trained on spliced mixed-protocol streams, using at most 30 s of future signal per decision.", "融合上下文视图（决策树与轻量 MLP）和在拼接混合范式数据流上训练的 4 位时间卷积网络，每次判定最多使用 30 s 未来信号。")],
      [t("STM32 deployment", "STM32 端侧部署"), t("Runs the complete streaming pipeline bare-metal on an STM32F407 within 1 MiB flash at 1.33% CPU load, producing labels identical to the Python reference implementation.", "完整流式管线以裸机方式运行在 STM32F407 上，闪存占用低于 1 MiB、片上 CPU 负载 1.33%，输出标签与 Python 参考实现逐点一致。")],
    ],
    facts: [
      t("Scored 83/100 on the public leaderboard under the ≤30 s look-ahead and ≤1 MiB flash constraints, winning First Prize (1st of 205 teams, €6,000) at the Helsinki on-site final.", "在 ≤30 s 前瞻与 ≤1 MiB 闪存约束下取得公开榜 83/100 得分，并在赫尔辛基现场决赛获一等奖（205 支队伍第 1 名，奖金 €6,000）。"),
      t("A tunable decision offset trades sensitivity against false stress alarms during rest without retraining.", "无需重新训练，调整决策偏置即可在灵敏度与静息时段压力误报率之间权衡。"),
    ],
    stack: ['STM32F407', 'C', 'Python', 'PPG', '4-bit TCN', 'TinyML'],
    links: [
      { href: 'https://huawei.agorize.com/en/challenges/2026-finland-tech-arena', label: t('Official challenge page', '官方赛事页面') },
    ],
    photos: [
      {
        src: '/images/huawei-arena-2026-award.webp',
        width: 1440,
        height: 811,
        alt: t('Team New Bee receiving the First Prize (€6,000) cheque from the Huawei Finland Tech Arena 2026 jury in Helsinki', 'Team New Bee 在赫尔辛基 Huawei Finland Tech Arena 2026 现场领取一等奖（€6,000）支票板'),
        caption: t('Award ceremony in Helsinki: First Prize (1st of 205 teams, €6,000) with the Huawei Finland jury.', '赫尔辛基颁奖现场：Team New Bee 与 Huawei Finland 评审团合影（一等奖，205 支队伍第 1 名，€6,000）。'),
        focus: 'award',
      },
      {
        src: '/images/huawei-arena-2026-team.webp',
        width: 1440,
        height: 1080,
        alt: t('Yizhen Bi and Donglin Li standing in front of the "Telling Stress from Sweat" final pitch slide in Helsinki', 'Yizhen Bi 与李栋林在赫尔辛基决赛现场 “Telling Stress from Sweat” 路演大屏前合影'),
        caption: t('Team New Bee (Yizhen Bi and Donglin Li) before the final pitch in Helsinki.', 'Team New Bee（Yizhen Bi 与李栋林）在赫尔辛基决赛路演大屏前合影。'),
        focus: 'team',
      },
      {
        src: '/images/huawei-arena-2026-stm32.webp',
        width: 1440,
        height: 1079,
        alt: t('STM32F407 development board connected via ST-Link V2 programmer for on-chip deployment verification', '通过 ST-Link V2 烧录器连接的 STM32F407 开发板，用于片上部署验证'),
        caption: t('STM32F407 target board connected via ST-Link V2 for bare-metal on-chip verification (1.33% CPU load, ≤1 MiB flash).', '通过 ST-Link V2 连接的 STM32F407 裸机部署验证开发板（片上 CPU 负载 1.33%，闪存 ≤1 MiB）。'),
      },
    ],
    game: { title: t('Stress or sweat?', '压力还是运动？'), goal: t('Read pulse width, skin conductance and motion rhythm to label each segment as Rest, Stress or Activity.', '结合脉搏宽度、皮肤电导与运动节律，判别每段信号属于静息、压力还是运动。') },
    caption: t('Wrist sensors, ≤30 s causal pipeline and STM32F407 bare-metal runtime', '腕部传感、≤30 秒因果管线与 STM32F407 裸机运行'),
    labels: [t('PPG · EDA · Temp', 'PPG · EDA · 皮温'), t('≤30 s pipeline', '≤30 s 管线'), 'STM32F407 · 1.33%'],
  },
  {
    id: 'hackabot-2026', title: t('Robots pushing a trolley together', '多机器人协同推车'),
    context: t('Hack-a-Bot 2026, UoM RoboSoc', 'Hack-a-Bot 2026，曼彻斯特大学 RoboSoc'), date: t('Mar. 2026', '2026.03'),
    award: t('Third prize', '三等奖'), role: t('Team leader', '团队负责人'),
    blurb: t("Up to three MONA differential-drive robots must push a trolley into a goal zone around obstacles, sensing only through a shared overhead camera and communicating over Wi-Fi. Perception, planning and formation control run centrally on a laptop as one closed loop.", "最多三台 MONA 差速机器人须绕开障碍、把推车推入目标区；感知只有一台共享的头顶相机，通信只有 Wi-Fi。感知、规划与编队控制集中运行在笔记本上，形成集中式控制回路。"),
    part: t('led the team and the whole software stack: ArUco localisation, clearance-aware A* planning, Pure Pursuit and PID tracking, and the robot link', '带队，并负责整套软件：ArUco 定位、留足安全距离的 A* 规划、Pure Pursuit 与 PID 跟踪，以及和机器人的通信'),
    steps: [
      [t("Perception", "感知"), t("ArUco pose estimation places every robot, the trolley and the goal in one arena frame, and a short-horizon tracker bridges brief marker dropouts. Obstacles are colour-segmented into an occupancy grid with the markers themselves masked out.", "ArUco 位姿估计把机器人、推车和目标区统一到场地坐标系，短时跟踪器补上标记的短暂丢失；障碍物经颜色分割写入占用栅格，并剔除标记自身所在区域。")],
      [t("Planning", "规划"), t("A* searches the grid with obstacles inflated by the robot footprint and a penalty on turning; the path is then simplified (Ramer–Douglas–Peucker) and smoothed (Chaikin). The trolley leg carries a heavier turn penalty because a pushing formation turns poorly.", "A* 在按机器人尺寸膨胀后的栅格上搜索，并对转向加罚；路径再经 Ramer–Douglas–Peucker 化简和 Chaikin 平滑。推车段的转向罚项更重，因为推车队形难以转弯。")],
      [t("Formation control", "编队控制"), t("Pure Pursuit with adaptive look-ahead brings each robot to its slot behind the trolley. During the push, a rigid-body controller holds every robot at a fixed offset from the trolley pose, correcting position and heading error with encoder-based yaw damping.", "Pure Pursuit（自适应前视距离）把各机器人送到推车后方的编队位置；合推阶段，刚体编队控制器让每台机器人相对推车位姿保持固定偏置，校正位置与航向误差，并以编码器做偏航阻尼。")],
    ],
    facts: [
      t("Fail-safe layers for a Wi-Fi control loop: a command watchdog on each robot, a stop on stale vision, and stall detection from the encoders.", "Wi-Fi 控制回路的安全保护：机器人端指令看门狗、视觉数据过期即停、编码器堵转检测。"),
      t("A mission state machine sequences binding (robot to marker), planning, approach and push, with an explicit fault state.", "任务状态机依次执行绑定（机器人与标记配对）、规划、接近、合推，并设有显式故障态。"),
    ],
    stack: ['OpenCV', 'ArUco', 'A*', 'Pure Pursuit', 'PID', 'TCP'],
    links: [{ href: 'https://hackabot-2026.com/live/project-4/', label: t('Official brief', '官方赛题') }],
    photos: [
      {
        src: '/images/hackabot-2026-mission.webp',
        width: 1440,
        height: 810,
        alt: t('Overhead camera frame of MONA robots pushing a trolley with ArUco pose markers, inflated obstacles and A* path overlay', '多台 MONA 机器人协同推车的头顶相机画面，叠加 ArUco 位姿标记、障碍膨胀边界与 A* 规划路径'),
        caption: t('Live overhead arena frame during an autonomous multi-robot trolley push run: ArUco pose tracking, obstacle inflation and planned A* path.', '多机器人协同推车实机俯视画面：ArUco 位姿跟踪、障碍膨胀与 A* 规划轨迹。'),
      },
      {
        src: '/images/hackabot-2026-arena.webp',
        width: 1440,
        height: 810,
        alt: t('Overhead arena localisation display showing tracked markers on the trolley, MONA robots, obstacles and goal zone', '场地俯视定位界面，同步标注推车、MONA 机器人、障碍物与目标区位置'),
        caption: t('Overhead arena localisation readiness view locking the trolley, MONA robots, obstacles and goal zone.', '场地俯视定位就绪画面：同步锁定推车、MONA 机器人、障碍区与目标区。'),
      },
    ],
    game: { title: t('Trolley push', '协同推车'), goal: t('Drive both robots and push the trolley into the goal zone.', '同时控制两台机器人，将推车推入终点区。') },
    caption: t('Overhead view of the arena', '场地俯视图'), labels: [t('Goal area', '目标区')],
  },
  {
    id: 'openclaw-2026', title: 'OperatorOne',
    context: t('UK AI Agent Hackathon EP4 × OpenClaw, Imperial College London', 'UK AI Agent Hackathon EP4 × OpenClaw，伦敦帝国理工学院'), date: t('Mar. 2026', '2026.03'),
    blurb: t("A multi-agent system that takes a business idea through product, marketing, sales and operations. A CEO orchestrator runs four specialist OpenClaw agents in stage-gated cycles towards a revenue target.", "一个把商业想法推进到产品、市场、销售与运营的多智能体系统：CEO 编排器以分阶段门控的循环调度四个 OpenClaw 专职智能体，向收入目标迭代。"),
    part: t('the CEO orchestrator, the dashboard’s run API and timeline, the GLM-5 model connection with its preflight check, the safety switches for live actions, and the submission documents', 'CEO 编排脚本，仪表板的运行接口和时间线，GLM-5 模型接入和预检，真实外发动作的安全开关，以及参赛提交材料'),
    steps: [
      [t("Orchestration", "编排"), t("The orchestrator holds the venture state (goal, budget, deadline) and runs Product → Marketing → Sales → Operations until the target is met or the cycle limit is reached. Every external action is gated by an approval file.", "编排器维护项目状态（目标、预算、期限），按产品 → 市场 → 销售 → 运营循环执行，直至达成目标或用尽轮次上限；所有对外动作都经审批文件门控。")],
      [t("Contracts", "契约"), t("Agents exchange typed, versioned JSON contracts instead of chained prompts. A validator checks every hand-off in CI, so a malformed output halts the pipeline rather than propagating downstream.", "智能体之间传递带类型与版本号的 JSON 契约，而非串联提示词；CI 中的校验器检查每一次交接，格式错误的产出会中止流水线，而不是向下游传播。")],
      [t("Feedback", "反馈"), t("Operations writes feedback and iteration contracts back to the upstream agents for the next cycle. The dashboard exposes a run API, a per-run timeline and error visualisation.", "运营智能体把反馈与迭代契约写回上游智能体，进入下一轮；仪表板提供运行接口、单次运行时间线和错误可视化。")],
    ],
    facts: [
      t("A dry-run mode exercises the full loop with simulated replies, making the demo reproducible at zero API cost; live email and deployment require a manual arm plus confirmation.", "演示模式以模拟回复跑通完整循环，零 API 成本即可复现；真实发信与部署须先手动解锁再二次确认。"),
      t("The GLM-5 provider sits behind a hard preflight gate with no silent fallback, and every model call is audited by model, step, latency and token use.", "GLM-5 接入设硬性预检、不做静默回退，每次模型调用按模型、步骤、延迟和用量留痕审计。"),
    ],
    stack: ['OpenClaw', 'Python', 'GLM-5', 'JSON', 'GitHub Actions'],
    links: [{ href: 'https://github.com/Daihaolin201/operator-one', label: t('Code on GitHub', 'GitHub 代码库') }],
    game: { title: t('Venture loop', '智能体经营循环'), goal: t('Keep four agents at capacity and clear stuck stages and complaints before they cost revenue.', '保持四个智能体满负荷运转，及时处理环节卡顿和客户投诉。') },
    caption: t('The CEO agent and the four agents it runs', 'CEO 智能体和它调度的四个智能体'),
    labels: [t('Product', '产品'), t('Marketing', '市场'), t('Sales', '销售'), t('Operations', '运营'), 'CEO', t('Dashboard: run timeline', '仪表板：运行时间线'), t('feedback', '反馈'), t('approval', '审批')],
  },
  {
    id: 'hackabot-2025', title: t('MONA delivery bot', 'MONA 自主配送机器人'),
    context: t('Hack-a-Bot 2025, UoM RoboSoc & Sony', 'Hack-a-Bot 2025，曼彻斯特大学 RoboSoc 与 Sony'), date: t('Mar. 2025', '2025.03'), award: t('First prize', '一等奖'),
    blurb: t("A 24-hour challenge: a MONA robot must deliver autonomously through a tape maze, Start → Pickup → Dropoff, in a single timed run, localised only from an overhead camera stream.", "24 小时挑战：MONA 机器人须在一次限时运行中自主穿越胶带迷宫，完成起点 → 取货点 → 卸货点的配送，定位只依赖头顶摄像头的视频流。"),
    part: t('the overhead vision, A* planning and PID control, and the Arduino code for the radio link and motor calibration', '头顶视觉、A* 规划和 PID 控制，以及无线链路和电机校准的 Arduino 代码'),
    steps: [
      [t("Mapping", "建图"), t("Adaptive Gaussian thresholding and morphological closing extract the tape network under uneven lighting. ArUco markers locate Start, Pickup, Dropoff and the robot, and each waypoint is snapped to the nearest traversable pixel.", "自适应高斯阈值配合形态学闭运算，在光照不均时提取胶带路网；ArUco 标记给出起点、取货点、卸货点与机器人位置，各航点吸附到最近的可通行像素。")],
      [t("Planning", "规划"), t("A 4-connected A* with a Manhattan heuristic plans both legs and joins them into one waypoint sequence.", "四连通 A*（曼哈顿启发）分别规划两段路线，并拼接为一条航点序列。")],
      [t("Control", "控制"), t("A PID loop on distance and heading error produces differential wheel commands, relayed laptop → USB → NRF24L01 → robot. Integral clamping with a reset at every waypoint prevents windup; the robot pauses and reverses at the pickup.", "PID 按距离与航向误差生成差速轮指令，经笔记本 → USB → NRF24L01 无线链路下发；积分限幅并在每个航点清零以防饱和，到取货点停顿后掉头。")],
    ],
    facts: [
      t("An encoder calibration routine measured the left–right motor mismatch to derive wheel compensation.", "以编码器标定程序测量左右电机差异，得出轮速补偿系数。"),
    ],
    stack: ['OpenCV', 'ArUco', 'A*', 'PID', 'NRF24L01', 'Arduino'],
    links: [{ href: 'https://uom-robosoc.github.io/tasks/Task%202.html', label: t('Official brief', '官方赛题') }, { href: mona, label: t('Open the PID challenge', '打开 PID 调参挑战') }],
    photos: [
      {
        src: '/images/hackabot-2025-award.webp',
        width: 1272,
        height: 1440,
        alt: t('Team members holding First Prize awards at Hack-a-Bot 2025 hosted by UoM RoboSoc and Sony', '团队成员在曼彻斯特大学 RoboSoc 与 Sony 主办的 Hack-a-Bot 2025 现场领取一等奖奖品'),
        caption: t('Receiving First Prize at Hack-a-Bot 2025 (UoM RoboSoc & Sony).', 'Hack-a-Bot 2025（曼彻斯特大学 RoboSoc 与 Sony）一等奖颁奖现场。'),
        focus: 'top',
      },
      {
        src: '/images/hackabot-2025-planner.webp',
        width: 1440,
        height: 837,
        alt: t('Laptop screen showing overhead tape-maze extraction, A* path from Start to Pickup and Dropoff, and PID telemetry', '笔记本电脑实时调试界面，显示头顶胶带迷宫提取、起点到取货与卸货点的 A* 路径及 PID 遥测'),
        caption: t('Live laptop view during the 24-hour hackathon showing overhead tape-maze extraction, A* route (Start → Pickup → Dropoff) and PID telemetry.', '24 小时黑客松现场实时调试画面：头顶相机胶带迷宫提取、起点→取货→卸货 A* 路径与 PID 遥测。'),
      },
      {
        src: '/images/hackabot-2025-mona.webp',
        width: 1440,
        height: 1143,
        alt: t('MONA differential-drive robot carrying a 3D-printed ArUco marker mount and NRF24L01 wireless transceiver', '加装 3D 打印 ArUco 标记支架与 NRF24L01 无线收发模块的 MONA 差速机器人'),
        caption: t('MONA differential-drive robot fitted with a 3D-printed ArUco marker mount and NRF24L01 radio transceiver.', '加装 3D 打印 ArUco 标记座与 NRF24L01 无线模块的 MONA 差速机器人。'),
      },
    ],
    game: { title: t('Delivery race', '配送竞速'), goal: t('Follow the tape from Start to Pickup to Dropoff ahead of the autopilot ghost.', '沿胶带依次到达起点、取货点、卸货点，先于自动驾驶影子完成。') },
    caption: t('Overhead view: Start → Pickup → Dropoff', '俯视图：起点 → 取货 → 卸货'), labels: [t('Start', '起点'), t('Pickup', '取货'), t('Dropoff', '卸货')],
  },
  {
    id: 'puzzlethon-2024', title: t('Line tracking and traffic signs', '循迹与交通标志识别'),
    context: t('NVIDIA PuzzleThon, Manchester Robotics and UoM', 'NVIDIA PuzzleThon，Manchester Robotics 与曼彻斯特大学'), date: t('Apr. 2023', '2023.04'), award: t('Second prize', '二等奖'),
    blurb: t("An autonomous PuzzleBot (Jetson Nano, ROS) must drive an unseen track with no human input: follow the line, obey red and green lights and act on direction signs.", "自主 PuzzleBot（Jetson Nano、ROS）须在未知赛道上无人干预地行驶：循线、遵守红绿灯、按方向标志动作。"),
    part: t('colour filtering and masking, line following and sign recognition', '颜色滤波与掩膜、循迹和标志识别'),
    steps: [
      [t("Perception", "感知"), t("A hardware GStreamer pipeline keeps camera latency low. The line centroid comes from a thresholded region of interest at the bottom of the frame; signs are segmented in HSV, perspective-rectified and classified from their pixel distribution; lights are found with HSV masks and a Hough circle transform after brightness normalisation.", "相机经 GStreamer 硬件管线低延迟采集。循线取画面底部感兴趣区域二值化后的质心；方向标志经 HSV 分割、透视校正，再按像素分布分类；信号灯先做亮度归一化，再以 HSV 掩膜和霍夫圆变换检测。")],
      [t("Architecture", "架构"), t("Perception and control run as separate ROS nodes: the perception node publishes line position, sign and light state on three topics, and the controller subscribes and latches the latest detections.", "感知与控制拆为两个 ROS 节点：感知节点在三个话题上发布线位置、标志与信号灯状态，控制节点订阅并锁存最新检测结果。")],
      [t("Control", "控制"), t("The controller steers proportionally on the line error and executes timed manoeuvres: a hold at red, differential-speed turns on left and right signs.", "控制节点按线偏差比例转向，并执行定时机动：红灯停车，左、右转标志时差速转向。")],
    ],
    facts: [
      t("Normalising brightness before colour thresholding kept light detection stable under changing room lighting.", "颜色阈值前先归一化亮度，环境光变化时信号灯检测依然稳定。"),
    ],
    stack: ['ROS', 'Python', 'OpenCV', 'Jetson Nano'],
    links: [{ href: 'https://www.linkedin.com/posts/manchesterrobotics-puzzlebot-autonomousdriving-ugcPost-7344312943968223232-FV-K/', label: t('Related post', '相关帖子') }],
    photos: [
      {
        src: '/images/puzzlethon-2023-award.webp',
        width: 1440,
        height: 1079,
        alt: t('NVIDIA PuzzleThon Second Prize presentation in a lecture room at The University of Manchester', '曼彻斯特大学报告厅内的 NVIDIA PuzzleThon 二等奖颁奖与答辩现场'),
        caption: t('NVIDIA PuzzleThon Second Prize presentation at The University of Manchester.', '曼彻斯特大学 NVIDIA PuzzleThon 二等奖颁奖与答辩现场。'),
      },
      {
        src: '/images/puzzlethon-2023-bot.webp',
        width: 1440,
        height: 1080,
        alt: t('Autonomous PuzzleBot robot with NVIDIA Jetson Nano compute module, CSI camera ribbon and differential-drive wheels', '搭载 NVIDIA Jetson Nano 计算模块、CSI 摄像头与差速轮的 PuzzleBot 自主小车'),
        caption: t('Autonomous PuzzleBot powered by NVIDIA Jetson Nano with CSI ribbon camera and differential drive.', '基于 NVIDIA Jetson Nano 与 CSI 相机的 PuzzleBot 自主行驶平台。'),
      },
      {
        src: '/images/puzzlethon-2023-vision.webp',
        width: 1440,
        height: 1080,
        alt: t('Laptop displaying OpenCV HSV mask windows beside the physical PuzzleThon track and miniature traffic signs', '实体 PuzzleThon 赛道与微缩交通标志旁的笔记本屏幕，显示 OpenCV HSV 掩膜实时调参窗口'),
        caption: t('Trackside GStreamer and OpenCV HSV mask tuning in front of the physical track and traffic signs.', '实体赛道与交通标志旁的 GStreamer 采集及 OpenCV HSV 掩膜实时整定。'),
      },
    ],
    game: { title: t('Sign recognition', '标志识别'), goal: t('Classify each light or sign as stop, slow or go before it reaches the car.', '在标志到达车前判断：停车、减速或通行。') },
    caption: t('Camera view: line strip, sign regions, light', '摄像头画面：找线窄带、标志分区、信号灯'), labels: [t('light', '信号灯'), t('sign', '标志'), t('stop 2 s', '停 2 秒')],
  },
  {
    id: 'traffic-cones', title: t('Smart traffic cones', '智能交通锥'),
    context: t('Third-year individual project, The University of Manchester', '本科三年级个人项目，曼彻斯特大学'), date: t('Sept. 2023 – May 2024', '2023.09—2024.05'),
    blurb: t("Robotic traffic cones that deploy themselves: four cone vehicles, one leader and three followers, queue at a set spacing and reproduce the leader’s route, directed from a handheld controller over an 802.15.4 radio network.", "可自主布设的机器人交通锥：四台锥桶车（一台领航、三台跟随）按设定间距列队并复现领航车的路线，由手持控制器经 802.15.4 无线网络指挥。"),
    part: t('all of it: the ESP32-S3 control board, the ESP32 and STM32 firmware, the radio protocol, the control loops and the experiments', 'ESP32-S3 控制板、ESP32 和 STM32 固件、无线协议、控制回路和实验，全部独立完成'),
    steps: [
      [t("Command", "指令"), t("A handheld STM32 controller sends commands over XBee (802.15.4) to the leader, which broadcasts them to the group by vehicle ID. A busy/idle flag and an end-of-frame marker arbitrate the half-duplex link so commands and telemetry never collide.", "手持 STM32 控制器经 XBee（802.15.4）把指令发给领航车，再按车辆 ID 广播给全组；半双工链路以忙闲标志和帧结束标记仲裁，指令与遥测互不冲突。")],
      [t("Spacing", "间距保持"), t("Each follower measures the gap to the vehicle ahead ultrasonically and regulates it with a distance PID, cascaded over per-wheel speed PID on the encoders.", "每台跟随车以超声测量与前车的间距，由距离 PID 调节，内环为基于编码器的轮速 PID。")],
      [t("Deployment", "布设"), t("The leader logs encoder counts for every straight and turn of the route and transmits the sequence; the followers replay it to take up the same formation.", "领航车记录路线中每段直行与转弯的编码器计数并发送，跟随车按序列复现，形成相同的布设队形。")],
    ],
    facts: [
      t("A custom ESP32-S3 board integrates the XBee radio, TB6612 motor driver, OLED, ultrasonic interface and a multi-rail power supply; layout faults found at bring-up were fixed in the next revision.", "自研 ESP32-S3 主控板集成 XBee 无线、TB6612 电机驱动、OLED、超声接口和多路电源；调试中发现的布局问题在下一版改正。"),
    ],
    stack: ['ESP32-S3', 'STM32', 'XBee 802.15.4', 'PCB', 'PID'],
    links: [{ href: 'https://github.com/Daihaolin201/Smart-TrafficCones', label: t('Code on GitHub', 'GitHub 代码库') }],
    photos: [
      {
        src: '/images/traffic-cones-boards.webp',
        width: 1440,
        height: 806,
        alt: t('Handheld STM32 Mbed LCD controller beside a custom ESP32-S3 control PCB, Digi XBee S2C (802.15.4) radio and USB adapter board', '手持 STM32/Mbed 液晶控制器与自研 ESP32-S3 主控 PCB、Digi XBee S2C（802.15.4）无线模块与 USB 转接座并排实物'),
        caption: t('Handheld STM32/Mbed LCD controller alongside the custom-designed ESP32-S3 control PCB, Digi XBee S2C (802.15.4) radio and USB adapter board.', '手持 STM32/Mbed 控制器与自研 ESP32-S3 主控 PCB、Digi XBee S2C（802.15.4）无线模块与 USB 转接座。'),
      },
      {
        src: '/images/traffic-cones-chassis.webp',
        width: 1440,
        height: 1080,
        alt: t('Assembled autonomous traffic-cone vehicle chassis with front ultrasonic rangefinder and motor-control stack', '组装完成的自主交通锥小车底盘，装有前置超声测距模块与电机驱动控制栈'),
        caption: t('Assembled autonomous cone-vehicle chassis with ultrasonic rangefinder and motor-control stack.', '组装完成的自主交通锥底盘、超声测距与驱动控制栈。'),
      },
      {
        src: '/images/traffic-cones-ranging.webp',
        width: 1440,
        height: 1080,
        alt: t('Benchtop ultrasonic ranging and distance-PID calibration setup for the smart traffic cones', '用于智能交通锥的桌面超声测距与距离 PID 标定实验装置'),
        caption: t('Benchtop ultrasonic spacing and distance-PID calibration setup.', '超声车距测量与距离 PID 标定实验。'),
      },
    ],
    game: { title: t('Lane closure', '车道封闭'), goal: t('Dispatch every cone to its slot before the car reaches the work zone.', '在车辆到达施工区前，将锥桶全部派往指定位置。') },
    caption: t('Handheld controller, 802.15.4 link, leader (4) and three followers', '手持控制器、802.15.4 链路、领航车（4）与三台跟随车'), labels: ['STM32', 'ESP32-S3 × 4', 'XBee', t('ultrasonic', '超声'), t('route as encoder counts', '以编码器计数记录路线')],
  },
  {
    id: 'esp-buggy', title: t('ESP buggy', 'ESP 自主循迹小车'),
    context: t('Embedded Systems Project, The University of Manchester', '嵌入式系统项目，曼彻斯特大学'), date: t('Sept. 2022 – May 2023', '2022.09—2023.05'),
    award: t('Third prize', '三等奖'),
    blurb: t("An autonomous line-following buggy on an STM32F401 (Mbed C++) for a course with slopes, a 180° turnaround and a controlled stop, built by a team of five from a custom sensor board up.", "基于 STM32F401（Mbed C++）的自主循迹小车，赛道包含坡道、180° 掉头与受控停车；五人团队从自制传感器板做起。"),
    part: t('circuit design and the sensor board (three revisions in Altium), software, and the system summary in the final report', '电路设计和传感器板（Altium 迭代三版）、软件，以及期末报告的系统部分'),
    steps: [
      [t("Sensing", "传感"), t("Six TCRT5000 reflective sensors feed LM393 comparators whose reference is derived from the supply, so thresholds track battery droop without ADC calibration. The sensor pattern maps to a weighted line error.", "六路 TCRT5000 反射式传感器接 LM393 比较器，参考电压取自同一电源，阈值随电池电压同步变化，无需 ADC 标定；传感器组合映射为加权偏差。")],
      [t("Control", "控制"), t("A PD loop on the line error sets the wheel-speed differential, and a PI loop on quadrature-encoder velocity holds speed on slopes; gains were tuned from Ziegler–Nichols starting values.", "PD 回路由偏差计算两轮差速，正交编码器测速的 PI 回路在坡道上稳住车速；增益以 Ziegler–Nichols 为起点整定。")],
      [t("State machine", "状态机"), t("A finite-state machine (hold, follow, turn-around, stop) is driven by Bluetooth LE commands. The turnaround spins until the centre sensor reacquires the line, independent of floor friction.", "有限状态机（待命、循迹、掉头、停车）由蓝牙 LE 指令驱动；掉头时原地旋转直至中间传感器重新捕获黑线，不受地面摩擦影响。")],
    ],
    facts: [
      t("Two sensors are staggered so one always covers the line across a break, with no extra logic.", "两路传感器错位布置，断线处始终有一路压线，无需额外逻辑。"),
      t("Third overall in the heats. Moving the battery forward and a lighter T-shaped chassis stopped the front lifting at speed.", "预赛总排名第三。电池前移并改用更轻的 T 形底盘，消除了高速时的车头抬起。"),
    ],
    stack: ['STM32', 'Mbed C++', 'Altium PCB', 'PID', 'BLE'],
    links: [],
    photos: [
      {
        src: '/images/esp-buggy-hall.webp',
        width: 1440,
        height: 1080,
        alt: t('Team standing beside the line-following track in Sackville Street Great Hall holding the STM32F401 buggy', '团队手持 STM32F401 循迹小车在曼大 Sackville Street 大礼堂正式赛道旁合影'),
        caption: t('Team beside the Sackville Street Great Hall competition track with the STM32F401 line-following buggy (Third Prize).', '团队在曼大礼堂正式赛道旁与 STM32F401 自主循迹小车合影（三等奖）。'),
        focus: 'team',
      },
      {
        src: '/images/esp-buggy-chassis.webp',
        width: 1440,
        height: 1080,
        alt: t('Assembled STM32F401 line-following buggy with front-mounted custom sensor board and T-shaped chassis', '搭载前置自制传感器板与 T 形底盘的 STM32F401 自主循迹小车整车'),
        caption: t('Assembled STM32F401 buggy showing the front-mounted custom sensor board and T-chassis layout.', '搭载前置自制传感器板与 T 形配重底盘的 STM32F401 循迹小车。'),
      },
      {
        src: '/images/esp-buggy-pcb.webp',
        width: 1440,
        height: 1080,
        alt: t('Close-up of the custom TCRT5000 reflective sensor array and LM393 comparator PCB designed in Altium', '使用 Altium 设计的 TCRT5000 反射式光电传感阵列与 LM393 比较器自制 PCB 特写'),
        caption: t('Custom TCRT5000 reflective sensor array and LM393 comparator PCB designed in Altium.', '使用 Altium 设计的 TCRT5000 反射式光电传感阵列与 LM393 比较器 PCB。'),
      },
    ],
    game: { title: t('Buggy PID tuning', '循迹小车 PID 整定'), goal: t('Find one gain set that completes all three tracks without leaving the line.', '找到一组增益，使小车不出线跑完三条赛道。') },
    caption: t('Six sensors, PD and PI loops, Bluetooth turn', '六个传感器、PD 与 PI 回路、蓝牙掉头'), labels: [t('6 sensors', '6 个传感器'), 'PD + PI', t('BLE turn', '蓝牙掉头')],
  },
  {
    id: 'mengfu-exoskeleton', title: t('Cable-driven upper-limb assistive exoskeleton', '穿戴式上肢绳驱助力外骨骼'),
    context: t('Shanghai Mengfu Education Technology', '上海梦浮教育科技'), date: t('Aug. 2023', '2023.08'),
    blurb: t("A wearable electromechanical prototype for carrying and upper-limb lifting assistance: a back-mounted motor drum and pulley group transmits assistive torque through Bowden cables to twin arm cuffs, controlled by a waist-mounted embedded switch box with travel-limit protection.", "面向搬运与上肢抬举辅助的穿戴式机电原型：背部集成电机卷筒与导向滑轮组，经鲍登线与拉索向双臂护具传递辅助力矩，由腰部嵌入式控制盒完成按键与负载触发及限位保护。"),
    part: t('mechanical–electrical integration, cable routing, motor drive and limit-protection firmware', '机电集成、拉索路径、电机驱动与限位保护固件'),
    steps: [
      [t("Cable transmission", "绳驱传动"), t("A back-mounted brushless motor turns a spool drum that tensions paired Bowden cables routed over shoulder guide pulleys, keeping actuator mass near the torso rather than on the arms.", "背部电机驱动卷筒拉紧成对鲍登线，经肩部导向滑轮把辅助拉力传递至双臂，将执行器重量集中在躯干而非手臂末端。")],
      [t("Frame & cuffs", "背架与双臂机构"), t("A contoured thoracic–lumbar brace carries the stainless steel spine plate, shoulder brackets and side tension assemblies so reaction forces distribute across the back and waist.", "贴合胸腰部的背架承载不锈钢背板、肩部支架与两侧张力组件，使反作用力均匀分散至背部与腰部。")],
      [t("Safety control", "嵌入式安全控制"), t("A waist-mounted control unit reads manual trigger inputs and monitors cable travel limits and battery supply, cutting motor drive cleanly when end-stops or over-current thresholds trigger.", "腰部控制盒采集按键触发信号并监测拉索行程限位与电池供电，在触及限位或过流阈值时及时切断驱动输出。")],
    ],
    facts: [
      t("Separating the motor drum onto the dorsal spine plate keeps both upper arms light during repeated lifting.", "将电机卷筒布置在背部支板上，在反复抬举过程中保持双臂轻量化。"),
      t("Modular 3D-printed pulley housings and battery cradle allow quick cable tensioning and field swaps during trials.", "模块化 3D 打印滑轮座与电池托架便于测试期间快速调整拉索张紧度与更换电池。"),
    ],
    stack: ['STM32', 'Bowden Cable', 'BLDC Drive', '3D Printing', 'LiPo'],
    links: [],
    photos: [
      {
        src: '/images/mengfu-exoskeleton-back.webp',
        width: 1440,
        height: 1079,
        alt: t('Back view of the wearable upper-limb exoskeleton showing the motor pulley drum, twin guide arms and battery control box', '穿戴式上肢外骨骼背部实拍，展示电机卷筒、双侧导向臂与电池控制盒'),
        caption: t('Back-mounted motor pulley drum, twin guide arms and battery control assembly.', '背部电机卷筒、双侧导向臂与电池控制盒总成。'),
      },
      {
        src: '/images/mengfu-exoskeleton-side.webp',
        width: 1079,
        height: 1440,
        alt: t('Side view of the wearable back frame, waist-mounted switch unit and upper-arm cable routing', '穿戴式背架侧面视图，展示腰部开关控制盒与手臂拉索走线'),
        caption: t('Side profile of the wearable frame, waist control unit and arm cable routing.', '侧面穿戴背架、腰部控制单元与手臂拉索路径。'),
      },
    ],
    game: { title: t('Cable assist balance', '拉索配平助力'), goal: t('Match assist torque to changing payloads without snapping a cable or stalling the lift.', '随负载变化实时调节拉索助力，在不超限拉断且不失速的前提下完成抬举。') },
    caption: t('Dorsal motor drum, Bowden cables, waist limit-protection unit', '背部卷筒、鲍登线传动与腰部限位控制'),
    labels: [t('Cable drive', '绳驱传动'), t('Arm cuffs', '双臂护具'), t('Limit cut-off', '限位保护')],
  },
  {
    id: 'mengfu-mechatronics', title: t('Climbing robot, GPS quadrotor & closed-loop rigs', '八舵机爬墙机器人、GPS 无人机与闭环测控样机'),
    context: t('Shanghai Mengfu Education Technology', '上海梦浮教育科技'), date: t('Jun. – Aug. 2023', '2023.06—2023.08'),
    blurb: t("Four specialised mobility and closed-loop control prototypes built during the same R&D term: an eight-servo alternating-gait wall-climbing robot, a quadrotor UAV with an M8N GPS/compass mast, an IMU tilt-controlled differential car with 1602 LCD telemetry and ultrasonic sensing, and an insulated solar thermal collector temperature controller.", "同一研发周期内完成的四套特种移动与闭环测控样机：八舵机交替步态连杆爬墙机器人、搭载 M8N GPS 与磁罗盘立杆的四旋翼无人机、带 1602 LCD 遥测与超声测距的 IMU 重力倾角遥控差速车，以及保温腔体太阳能集热器智能温控系统。"),
    part: t('feasibility prototyping, embedded control loops, bus and wireless links across all four hardware rigs', '四套样机的可行性原型搭建、嵌入式控制回路以及总线与无线链路调试'),
    steps: [
      [t("Gait & flight navigation", "多自由度步态与飞控导航"), t("An eight-servo linkage chassis sequences alternating suction-foot steps over serial bus servos, while a custom quadrotor integrates a raised M8N GPS and magnetometer mast clear of power-distribution interference.", "八舵机连杆底盘经总线舵机编排交替吸附步态；自制四旋翼无人机采用抬高式 M8N GPS 与磁罗盘立杆以避开配电板电磁干扰。")],
      [t("Tilt link & collision guard", "倾角遥控与超声防撞"), t("A breadboard IMU transmitter maps hand pitch and roll into differential wheel commands over wireless UART, while the vehicle renders live link and ultrasonic range telemetry on a 1602 LCD.", "手持面包板 IMU 发射端将俯仰与横滚倾角映射为差速轮速指令经无线串口下发，车端 1602 LCD 实时显示链路状态与超声测距。")],
      [t("Solar thermal loop", "太阳能温差闭环调节"), t("Inside a foil-insulated collector chamber, temperature probes drive a closed-loop heater and vent controller to hold the target cavity temperature under changing ambient irradiance.", "在锡箔保温集热腔体内，温度探头反馈驱动闭环加热与散热调节，在环境光照波动下维持腔体目标温度。")],
    ],
    facts: [
      t("Shared embedded debugging patterns (UART/I2C/RS-485 bus checks, power-rail isolation and fail-safe stops) accelerated bring-up across all four platforms.", "跨平台复用串口/I2C/RS-485 总线排查、电源隔离与失联保护框架，缩短了四套样机的联调周期。"),
    ],
    stack: ['Arduino', 'ESP32', 'M8N GPS', 'IMU', 'Bus Servos', 'PID'],
    links: [],
    photos: [
      {
        src: '/images/mengfu-wallclimber.webp',
        width: 810,
        height: 1440,
        alt: t('Top view of the eight-servo linkage wall-climbing robot chassis, lithium battery and control board', '八舵机连杆爬墙机器人底盘、锂电池与多路控制板俯视实拍'),
        caption: t('Eight-servo linkage wall-climbing robot chassis and multi-channel power and control board.', '八舵机连杆爬墙机器人底盘与多路供电控制板。'),
      },
      {
        src: '/images/mengfu-quadrotor.webp',
        width: 810,
        height: 1440,
        alt: t('Custom quadrotor UAV prototype fitted with a top-mounted M8N GPS and compass mast and LiPo battery', '顶部安装 M8N GPS 与磁罗盘立杆及锂电池组的四旋翼无人机样机'),
        caption: t('Quadrotor UAV prototype fitted with an M8N GPS and compass navigation mast.', '搭载 M8N GPS/磁罗盘立杆的四旋翼无人机样机。'),
        focus: 'team',
      },
      {
        src: '/images/mengfu-gravity-car.webp',
        width: 1080,
        height: 1440,
        alt: t('IMU tilt-controlled differential-drive robot car with 1602 LCD telemetry display beside the handheld breadboard transmitter', '带 1602 液晶遥测屏的 IMU 重力感应遥控差速小车及手持面包板发射端'),
        caption: t('IMU tilt-controlled differential-drive car with handheld breadboard transmitter and 1602 LCD telemetry.', 'IMU 重力感应遥控差速小车、手持面包板发射端与 1602 LCD 遥测屏。'),
      },
      {
        src: '/images/mengfu-solar-collector.webp',
        width: 1440,
        height: 1080,
        alt: t('Team members beside the foil-insulated solar thermal collector box during closed-loop temperature control testing', '团队在保温集热箱旁进行太阳能集热器智能温控系统联调测试'),
        caption: t('Insulated solar thermal collector chamber and closed-loop temperature control bench test.', '太阳能集热器智能温度管理系统保温集热箱与团队联调。'),
        focus: 'team',
      },
    ],
    game: { title: t('Multi-rig control desk', '多执行器闭环联调'), goal: t('Keep climbing grip, UAV hover altitude and solar cavity temperature inside target bands at once.', '同时将爬墙吸附、无人机悬停高度与集热腔温度维持在目标区间内。') },
    caption: t('Gait servos, M8N GPS quadrotor, IMU car and solar thermal loop', '步态舵机、M8N 无人机、倾角遥控车与集热温控'),
    labels: [t('8-servo + UAV', '步态与飞控'), t('IMU + LCD', '倾角与遥测'), t('Thermal PID', '温差闭环')],
  },
  {
    id: 'ic-nfc-hardware', title: t('Cleanroom IC fabrication & campus-map NFC PCB', '洁净室微电子工艺与自研校园地图 NFC 电路板'),
    context: t('Microelectronics & PCB Craft, The University of Manchester', '微电子实验与硬件设计，曼彻斯特大学'), date: t('Feb. – Dec. 2023', '2023.02—2023.12'),
    blurb: t("Yellow-light cleanroom photolithography and device characterisation at The University of Manchester, alongside an independently designed and fabricated 13.56 MHz passive NFC campus-map PCB combining copper-and-silkscreen road artwork on the front with a planar spiral antenna, NFC tag IC pads and millimetre ruler on the back.", "曼彻斯特大学黄光洁净室半导体光刻与器件测试实践，以及独立设计打样的 13.56 MHz 无源 NFC 校园地图电路板：正面以铜箔与丝印绘制曼大校园路网，背面集成平面螺旋感应线圈、NFC 标签芯片焊盘与直尺刻度。"),
    part: t('cleanroom lab runs, schematic and two-layer PCB layout, 13.56 MHz coil sizing and silkscreen artwork', '洁净室工艺实验、原理图与双层 PCB 布局、13.56 MHz 天线线圈计算及丝印绘制'),
    steps: [
      [t("Cleanroom fabrication", "黄光洁净室工艺与测试"), t("Completed yellow-light cleanroom microelectronics processing steps—photoresist spin-coating, mask exposure, development and probe-station electrical checks—under strict contamination controls.", "在黄光洁净室环境下完成涂胶、掩膜曝光、显影与探针台电学特性测量等微电子基础工艺流程。")],
      [t("13.56 MHz planar coil", "13.56 MHz 平面线圈与谐振匹配"), t("Sized a multi-turn rectangular planar spiral inductor on FR-4 to resonate with the tag IC internal capacitance near 13.56 MHz so standard phones energise and read the card passively.", "在 FR-4 基板上计算多匝矩形平面螺旋电感尺寸，与标签芯片内部电容在 13.56 MHz 附近谐振匹配，实现手机无源感应读取。")],
      [t("Map artwork & ruler", "双面丝印路网与阻焊工艺"), t("Vectorised The University of Manchester campus road grid onto the front copper and silkscreen layers under purple soldermask, and placed a 5 cm millimetre scale along the rear edge.", "将曼彻斯特大学校园路网矢量化排布于紫色阻焊正面铜箔与丝印层，并在背面边缘集成 5 cm 毫米刻度标尺。")],
    ],
    facts: [
      t("Tuning coil turns and trace spacing kept the passive card readable through a standard smartphone NFC reader without external batteries.", "合理控制线圈匝数与线距，使无源卡片无需电池即可被常规手机 NFC 稳定读取。"),
    ],
    stack: ['Cleanroom IC', '13.56 MHz NFC', 'PCB Layout', 'LC Resonance', 'Purple Soldermask'],
    links: [],
    photos: [
      {
        src: '/images/moment-cleanroom-ic.webp',
        width: 1440,
        height: 1080,
        alt: t('Students in cleanroom suits inside the yellow-light microelectronics fabrication lab at The University of Manchester', '身着洁净服的学生在曼彻斯特大学微电子黄光洁净室实验室开展工艺实验'),
        caption: t('Yellow-light microelectronics fabrication cleanroom lab at The University of Manchester.', '曼彻斯特大学微电子黄光洁净室芯片工艺实验。'),
      },
      {
        src: '/images/pcb-nfc-card-front.webp',
        width: 1080,
        height: 1440,
        alt: t('Front side of custom purple-soldermask NFC circuit boards silk-screened with The University of Manchester campus road map', '自研紫色阻焊 NFC 电路板正面，丝印曼彻斯特大学校园路网地图'),
        caption: t('Front side of the custom purple-soldermask NFC PCB silk-screened with The University of Manchester campus map.', '自研紫色阻焊曼大校园地图丝印 NFC 电路板正面。'),
        focus: 'upper',
      },
      {
        src: '/images/pcb-nfc-card-back.webp',
        width: 1080,
        height: 1440,
        alt: t('Back side of the custom NFC circuit boards showing planar spiral inductive coils, NFC chip pads and millimetre ruler scale', '自研 NFC 电路板背面，展示平面螺旋感应天线线圈、NFC 芯片焊盘与刻度标尺'),
        caption: t('Back side showing the 13.56 MHz planar spiral antenna coil, NFC chip footprint and ruler scale.', '背面平面螺旋感应天线线圈、NFC 芯片焊盘与刻度标尺。'),
      },
    ],
    game: { title: t('13.56 MHz LC tuning', '13.56 MHz 谐振调谐'), goal: t('Adjust coil turns and tuning capacitance to lock the planar NFC antenna onto 13.56 MHz.', '调节线圈匝数与匹配电容，使平面 NFC 天线精准锁定 13.56 MHz 谐振频率。') },
    caption: t('Yellow-light cleanroom, 13.56 MHz spiral coil and campus-map silkscreen', '黄光洁净室、13.56 MHz 平面线圈与校园地图丝印'),
    labels: [t('Cleanroom', '黄光洁净室'), '13.56 MHz LC', t('2-layer PCB', '双面丝印')],
  },
  {
    id: 'software-tools-2026', title: t('CSF Pilot and research tools', 'CSF Pilot 与科研工具'),
    context: t('Desktop software for HPC, literature and figures', '桌面软件：集群作业、文献、论文图'), date: t('Jul. 2026 – present', '2026.07—至今'),
    blurb: t("CSF Pilot is a desktop client (PySide6) for the University of Manchester CSF3 HPC cluster. It keeps one MFA-authenticated SSH session, multiplexes file transfer, Slurm job control, an editor, a terminal and usage analytics over it, and exposes the session to AI agents through an MCP server.", "CSF Pilot 是曼彻斯特大学 CSF3 高性能计算集群的桌面客户端（PySide6）。它维持一条经多因素认证的 SSH 会话，在其上复用文件传输、Slurm 作业管理、编辑器、终端和用量分析，并通过 MCP 服务把这条会话开放给 AI 智能体。"),
    steps: [
      [t("Session", "会话"), t("One paramiko transport, authenticated once through keyboard-interactive MFA, carries SFTP, Slurm exec channels and an interactive PTY. Channel concurrency stays below the server’s per-connection session limit under an ordered lock hierarchy.", "一条 paramiko 传输层只做一次键盘交互式多因素认证，其上同时承载 SFTP、Slurm 命令通道与交互式 PTY；通道并发控制在服务器单连接会话上限以内，并按固定次序加锁以避免死锁。")],
      [t("Agent access", "智能体接入"), t("An MCP server exposes cluster operations to AI agents such as Claude Code. A loopback bridge lets them reuse the GUI’s authenticated session; requests and responses carry mutual HMAC signatures, so a process without the token can neither call the bridge nor impersonate it.", "MCP 服务把集群操作开放给 Claude Code 等 AI 智能体；回环桥接让它们复用图形界面已认证的会话，请求与响应双向 HMAC 签名，拿不到令牌的进程既无法调用桥接，也无法冒充它。")],
      [t("Job lifecycle", "作业生命周期"), t("squeue is polled with back-off and outage detection. A per-user job ledger reconciles jobs that leave the queue through one batched sacct query, so the true final state, the notification and the result download survive laptop sleep.", "以带退避与故障检测的方式轮询 squeue；按用户维护的作业台账在作业离开队列后，以一次批量 sacct 查询对账，电脑中途休眠也能取回真实终态、发出通知并下载结果。")],
    ],
    facts: [
      t("The built-in assistant’s only route to the shell is a parser, not a filter: it rejects chaining, redirection, substitution and globs, allowlists programs and options, and rebuilds the command from validated tokens.", "内置助手触达 shell 的唯一途径是解析器而非过滤器：拒绝命令串联、重定向、命令替换与通配符，对程序和参数做白名单，再由校验过的词元重建命令。"),
      t("Remote processes are stopped with TERM then KILL, because closing an SSH channel does not terminate the remote command.", "远端进程先发 TERM、再发 KILL，因为关闭 SSH 通道并不会终止远端命令。"),
      t("Paper Radar ranks arXiv, OpenAlex and Semantic Scholar candidates against a Zotero library with two separate, inspectable scores; FigForge renders CSV and MATLAB data to publication vector figures from a reproducible JSON spec.", "Paper Radar 以 Zotero 文库为参照，对 arXiv、OpenAlex、Semantic Scholar 候选论文给出两项独立、可解释的评分；FigForge 从可复现的 JSON 图形规格出发，把 CSV 与 MATLAB 数据渲染为论文矢量图。"),
    ],
    stack: ['PySide6', 'paramiko', 'Slurm', 'MCP', 'pytest'], links: [],
    game: { title: t('Cluster scheduling', '集群作业调度'), goal: t('Schedule incoming Slurm jobs onto the nodes before the queue overflows.', '在队列溢出前，将新到的 Slurm 作业排上节点。') },
    caption: t('CSF Pilot: one MFA session, agent access over MCP, job lifecycle', 'CSF Pilot：单次认证的会话、MCP 智能体接入、作业生命周期'),
    labels: [t('Session', '会话'), t('Agent access', '智能体接入'), t('Job lifecycle', '作业生命周期')],
  },
  {
    id: 'local-workbenches', title: t('Teaching workbenches', '教学工作台'),
    context: t('Local-first browser apps for tutoring and student support', '家教与学生服务用的本地浏览器应用'), date: t('Sept. 2026 – present', '2026.09—至今'),
    blurb: t("A local-first, single-file web application that runs a tutoring practice end to end: students, scheduling, lesson preparation, homework, feedback, credit-hour packages and pay reconciliation. The system of record is one JSON file in a user-chosen folder, accessed through the File System Access API.", "本地优先的单文件 Web 应用，覆盖家教业务全流程：学生、排课、备课、作业、课后反馈、课时包与工资对账。权威数据是用户所选文件夹中的一个 JSON 文件，经 File System Access API 读写。"),
    steps: [
      [t("Persistence", "持久化"), t("Every save writes the JSON record atomically after keeping a timestamped backup; the browser cache is treated as a snapshot, never as the source of truth.", "每次保存先留时间戳备份，再以原子方式写入 JSON；浏览器缓存只作快照，不作为权威数据。")],
      [t("Concurrency", "并发"), t("Concurrent tabs are detected even without storage events, so a stale tab cannot overwrite a newer save. A diff view lists changed, added and removed rows, and both versions are pinned as backups before one is adopted.", "即使没有 storage 事件也能识别多标签页并发，过期页面无法覆盖较新的保存；差异视图列出改动、新增与删除的行，采用某一版本前两份均固定备份。")],
      [t("Outputs", "输出"), t("Lessons export as ICS with time-zone-aware deadlines, feedback exports to Markdown and print-ready PDF, and pay is reconciled only from verified taught sessions.", "课表导出为 ICS 并正确处理时区，反馈导出为 Markdown 与可打印 PDF，工资仅依据已核实的授课记录对账。")],
    ],
    facts: [
      t("A corrupt cache is preserved verbatim and never adopted; data written by a newer schema opens read-only so unknown fields survive.", "损坏的缓存原样保留、不被采用；新版本数据结构写入的数据以只读方式打开，未知字段不会丢失。"),
      t("A sister workbench supports a student-services role: SOP checklists, calendar, fees and hours, and formal reports that export only once their evidence is verified.", "同类工作台另用于学生服务工作：SOP 清单、日程、费用与课时，正式报告须在证据核验后方可导出。"),
    ],
    stack: ['HTML', 'JavaScript', 'File System Access API', 'ICS', 'node:test'], links: [],
    game: { title: t('Weekly timetable', '一周排课'), goal: t('Schedule every lesson within the constraints, then export the calendar.', '在约束内排入全部课程，再导出日历。') },
    caption: t('Record, resolve conflicts, export', '记录、防冲突、导出'), labels: ['ICS', 'Markdown', 'PDF', t('backups', '备份')],
  },
  ];
}
