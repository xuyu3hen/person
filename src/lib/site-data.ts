export type SocialLink = {
  label: string;
  href: string;
};

export type Project = {
  name: string;
  description: string;
  tech: string[];
  repoUrl: string;
  demoUrl?: string;
  featured?: boolean;
};

export type TimelineItem = {
  org: string;
  role: string;
  time: string;
  bullets: string[];
};

export type AwardOrTalk = {
  year: number;
  title: string;
  note?: string;
  link?: string;
};

const projects: Project[] = [
  {
    name: "机车检修手持机客户端 (jcjx-phone)",
    description:
      "面向安卓手持机定制开发的机车检修系统客户端，基于 Flutter。支持车间派工、检修进度、调车计划、售后临修登记、入段细录等核心作业场景，配置多环境 Flavor 与 CI/CD 自动化发布。",
    tech: ["Flutter", "Dart", "Android", "CI/CD"],
    repoUrl: "https://github.com/xuyu3hen/jcjx-phoneNew",
    featured: true,
  },
  {
    name: "机务系统数字化管控平台手机端 (jwDataCenter)",
    description:
      "机务系统数字化管控平台的移动端 APP，实现 200 项指标、31 张报表、违章违纪实时录入与确认申诉流程，支持消息推送与分层级权限控制。",
    tech: ["Flutter", "Android", "Push"],
    repoUrl: "https://github.com/xuyu3hen/jwDataCenter",
    featured: true,
  },
  {
    name: "车站客运管理手持端 (wkl_mobile)",
    description:
      "基于 Flutter 开发的车站客运管理手持端 App，覆盖 BOM 票务核销/验证、采购单据操作，提供离线凭证恢复、应用内 APK 更新、相册/拍照附件上传等能力。",
    tech: ["Flutter", "Dart", "Android"],
    repoUrl: "https://github.com/xuyu3hen/wkl_mobile",
    featured: true,
  },
  {
    name: "迷亭桑的梦想生活 (person)",
    description:
      "个人数字花园：Next.js 15 + React 19 构建的个人主页与后台管理系统，支持日记、笔记、计划、体型追踪等，部署于 Vercel。",
    tech: ["Next.js", "TypeScript", "Tailwind", "Vercel"],
    repoUrl: "https://github.com/xuyu3hen/person",
    featured: true,
  },
];

export const site = {
  name: "迷亭桑的梦想生活",
  title: "Journal · Plans · Life",
  tagline: "记录日常，整理计划，慢慢生活。",
  intro: "",
  location: "China",
  timezone: "UTC+8",
  email: "yu3hen@126.com",
  cvUrl: "/cv.txt",
  socials: [
    { label: "GitHub", href: "https://github.com/xuyu3hen" },
    { label: "知乎", href: "https://www.zhihu.com/people/miting-92" },
    {
      label: "Bilibili",
      href: "https://space.bilibili.com/337301704?spm_id_from=333.1007.0.0",
    },
    { label: "Gitee", href: "https://gitee.com/xu-yuchen00" },
  ] satisfies SocialLink[],
  projects,
  experience: [
    {
      org: "武汉楚科研发部（原武汉铁路局信息所）",
      role: "软件工程师",
      time: "2022 — 至今",
      bullets: [
        "参与机车检修管理信息系统等核心业务系统的客户端开发。",
        "负责安卓手持机客户端功能迭代与架构优化，保障系统稳定运行。",
      ],
    },
    {
      org: "华中科技大学",
      role: "计算机科学与技术 · 学士",
      time: "2018 — 2022",
      bullets: [
        "第一学期就读于土木工程专业，第二学期起转专业至计算机科学与技术。",
        "系统学习数据结构、操作系统、计算机网络等核心课程，打下扎实工程基础。",
      ],
    },
  ] satisfies TimelineItem[],
  awards: [] satisfies AwardOrTalk[],
  talks: [] satisfies AwardOrTalk[],
};

export const nav = [
  { id: "home", label: "首页" },
  { id: "about", label: "关于我" },
  { id: "projects", label: "开源项目" },
  { id: "contact", label: "联系方式" },
] as const;

