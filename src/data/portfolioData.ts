import profileAvatar from '../assets/pict_02_26_opt.jpg';

import wmsLogin from '../assets/projects/wms_login.png';
import wmsDashboard from '../assets/projects/wms_dashboard.png';
import wmsCreate from '../assets/projects/wms_create.png';
import mutuSekolah from '../assets/projects/mutu_sekolah.png';
import mutuSekolahDashboard from '../assets/projects/mutu_sekolah_dashboard.png';
import omnicareLogin from '../assets/projects/omnicare_login.png';
import omnicareTickets from '../assets/projects/omnicare_tickets.png';
import omnicareInbox from '../assets/projects/omnicare_inbox.png';
import omnicareLiveChat from '../assets/projects/omnicare_live_chat.png';
import omnicareCall from '../assets/projects/omnicare_call.png';
import omnicareAppReview from '../assets/projects/omnicare_app_review.png';
import moneyManageIos from '../assets/projects/money_manage_home_ios.png';
import moneyManageHome from '../assets/projects/money_manage_home.png';
import webForum from '../assets/projects/web_forum.png';
import webDetailAuction from '../assets/projects/web_detail_auction.png';
import webAuction from '../assets/projects/web_acution.png';
import mobileTokodapur from '../assets/projects/mobile_tokodapur.png';
import marketingLanding from '../assets/projects/marketing_landing.png';
import singaidLanding from '../assets/projects/singaid_landing.png';
import singaidBlog from '../assets/projects/singaid_blog.png';
import degadaiAdmin from '../assets/projects/degadai_admin.png';

export type LocationId =
  | 'profile'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'education'
  | 'contact';

export interface ProfileData {
  name: string;
  roles: string[];
  location: string;
  bio: string;
  avatar: string;
  stats: { label: string; href?: string }[];
}

export interface ExperienceItem {
  company: string;
  position: string;
  period: string;
  responsibilities: string[];
  technologies: string[];
}

export interface ProjectGalleryItem {
  image: string;
  title: string;
}

export interface ProjectItem {
  name: string;
  overview: string;
  contribution: string;
  techStack: string[];
  url: string | null;
  thumbnail: string;
  gallery: ProjectGalleryItem[];
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface EducationItem {
  institution: string;
  degree: string;
  period: string;
}

export interface ContactLink {
  label: string;
  value: string;
  href: string;
  icon: string;
}

export interface PortfolioContentMap {
  profile: ProfileData;
  experience: ExperienceItem[];
  projects: ProjectItem[];
  skills: SkillGroup[];
  education: {
    items: EducationItem[];
    certificationsNote: string;
  };
  contact: {
    summary: string;
    links: ContactLink[];
  };
}

export const PORTFOLIO_DATA: PortfolioContentMap = {
  profile: {
    name: 'Fawwaz Bayureksa',
    roles: ['Full Stack Developer', 'Software Developer', 'Mobile Developer'],
    location: 'Jakarta & Makassar, Indonesia',
    bio: 'Full stack developer from Indonesia with over five years of experience shipping web and mobile applications. Started programming in college in 2018 and currently works on fintech systems at PT Abadi Sejahtera Finansindo.',
    avatar: profileAvatar,
    stats: [
      { label: '5+ Years Experience' },
      { label: '8+ Projects Delivered' },
      {
        label: '70+ GitHub Repositories',
        href: 'https://github.com/fawazbayureksa/?tab=repositories',
      },
      { label: 'Fintech & Operations' },
    ],
  },

  experience: [
    {
      company: 'PT ABADI SEJAHTERA FINANSINDO',
      position: 'Senior Full Stack Developer',
      period: 'January 2023 - Present',
      responsibilities: [
        'Build and maintain fintech web applications and backend services.',
        'Develop multi-tenant customer service, marketing campaign, and internal operational tools.',
      ],
      technologies: ['React.js', 'Next.js', 'Laravel', 'Golang', 'PostgreSQL', 'Redis', 'RabbitMQ'],
    },
    {
      company: 'PT TEKINDO SOLUSI INDONESIA',
      position: 'Frontend & Mobile Developer',
      period: 'April 2022 - December 2022',
      responsibilities: [
        'Built responsive web frontends and cross-platform React Native mobile apps.',
        'Worked with backend and product teams on e-commerce storefront and admin features.',
      ],
      technologies: ['React.js', 'React Native', 'JavaScript', 'Tailwind CSS'],
    },
    {
      company: 'Freelance Full Stack Developer',
      position: 'Independent Client Work',
      period: '2026 - Present',
      responsibilities: [
        'Build web apps, mobile apps, and internal dashboards for client teams.',
      ],
      technologies: ['Next.js', 'React.js', 'Laravel', 'Supabase', 'Firebase'],
    },
  ],

  projects: [
    {
      name: 'OmniCare Platform (Web)',
      overview:
        'Multi-tenant customer service web platform supporting regional support teams across ticketing, live chat, call center queues, and app review replies.',
      contribution: 'Full Stack Web Development',
      techStack: ['React.js', 'Next.js', 'Laravel', 'PostgreSQL', 'Redis'],
      url: null,
      thumbnail: omnicareLogin,
      gallery: [
        { image: omnicareLogin, title: 'Multi-Tenant Login' },
        { image: omnicareTickets, title: 'Ticket Queue' },
        { image: omnicareInbox, title: 'Shared Inbox' },
        { image: omnicareLiveChat, title: 'Live Chat Console' },
        { image: omnicareCall, title: 'Call Center View' },
        { image: omnicareAppReview, title: 'App Review Replies' },
      ],
    },
    {
      name: 'Warehouse Management System (Web)',
      overview:
        'Web platform for tracking warehouse stock levels, recording inbound and outbound item transactions, and reviewing operational KPIs.',
      contribution: 'Full Stack Web Development',
      techStack: ['React.js', 'Laravel', 'MySQL'],
      url: null,
      thumbnail: wmsLogin,
      gallery: [
        { image: wmsLogin, title: 'Login Screen' },
        { image: wmsDashboard, title: 'Stock & KPI Dashboard' },
        { image: wmsCreate, title: 'New Warehouse Transaction' },
      ],
    },
    {
      name: 'Singa Fintech Marketing System (Web)',
      overview:
        'Web campaign manager for running promotional offers to returning borrowers and new customer acquisition.',
      contribution: 'Full Stack Development',
      techStack: ['React.js', 'Laravel', 'PostgreSQL'],
      url: null,
      thumbnail: marketingLanding,
      gallery: [{ image: marketingLanding, title: 'Campaign Landing View' }],
    },
    {
      name: 'Singa Fintech Solutions (Web)',
      overview:
        'Public company website and blog for Singa ID covering its fintech products and updates.',
      contribution: 'Web Development',
      techStack: ['React.js', 'Next.js', 'Tailwind CSS'],
      url: 'https://singa.id',
      thumbnail: singaidLanding,
      gallery: [
        { image: singaidLanding, title: 'Singa ID Home Page' },
        { image: singaidBlog, title: 'Singa ID Blog' },
      ],
    },
    {
      name: 'MyMoneyManage (iOS & Android & Web)',
      overview:
        'Cross-platform personal finance app on iOS, Android, and web for logging daily expenses and setting monthly budgets.',
      contribution: 'Mobile & Web Development',
      techStack: ['React Native', 'Swift', 'React.js', 'Firebase'],
      url: null,
      thumbnail: moneyManageIos,
      gallery: [
        { image: moneyManageIos, title: 'Mobile Home Screen' },
        { image: moneyManageHome, title: 'Web Expense Dashboard' },
      ],
    },
    {
      name: 'Tokodapur Ecosystem (Web & Mobile)',
      overview:
        'Kitchenware e-commerce platform combining a web store, live product auctions, and a React Native mobile app.',
      contribution: 'Frontend & Mobile Development',
      techStack: ['React.js', 'React Native', 'JavaScript'],
      url: null,
      thumbnail: webForum,
      gallery: [
        { image: webForum, title: 'Web Storefront' },
        { image: webDetailAuction, title: 'Auction Item Detail' },
        { image: webAuction, title: 'Active Auctions List' },
        { image: mobileTokodapur, title: 'React Native Mobile App' },
      ],
    },
    {
      name: 'Mutu Sekolah (Web)',
      overview:
        'Web application for schools to track quality indicators, record evaluation scores, and export assessment reports.',
      contribution: 'Full Stack Web Development',
      techStack: ['Laravel', 'PHP', 'MySQL'],
      url: null,
      thumbnail: mutuSekolah,
      gallery: [
        { image: mutuSekolah, title: 'Portal Home' },
        { image: mutuSekolahDashboard, title: 'Evaluation Dashboard' },
      ],
    },
    {
      name: 'Degadai Admin Page (Web)',
      overview:
        'React admin dashboard for managing online pawnshop submissions, branch records, and customer transactions.',
      contribution: 'Frontend Development',
      techStack: ['React.js', 'JavaScript'],
      url: null,
      thumbnail: degadaiAdmin,
      gallery: [{ image: degadaiAdmin, title: 'Admin Dashboard' }],
    },
  ],

  skills: [
    {
      category: 'Frontend Development',
      items: ['JavaScript', 'React.js', 'Next.js', 'Tailwind CSS'],
    },
    {
      category: 'Backend Development',
      items: ['PHP', 'Laravel', 'Golang', 'RabbitMQ', 'Redis'],
    },
    {
      category: 'Mobile Development',
      items: ['React Native', 'Swift'],
    },
    {
      category: 'Database & Infrastructure',
      items: [
        'SQL',
        'MySQL',
        'PostgreSQL',
        'Firebase',
        'Supabase',
        'Google Cloud Platform',
        'Alibaba Cloud',
        'Linux',
        'Jenkins',
        'Grafana',
        'Prometheus',
      ],
    },
    {
      category: 'Tools & Workflow',
      items: ['GitLab', 'GitHub', 'Jira', 'Claude', 'ChatGPT', 'GitHub Copilot'],
    },
  ],

  education: {
    items: [
      {
        institution: 'POLITEKNIK LP3I MAKASSAR',
        degree: 'Management Informatics',
        period: '2018 - 2021',
      },
      {
        institution: 'SMK NEGERI 1 GOWA',
        degree: 'Accounting',
        period: '2015 - 2018',
      },
    ],
    certificationsNote: 'No formal certifications listed in current portfolio.',
  },

  contact: {
    summary:
      'Based in Jakarta and Makassar, Indonesia. Available for remote full-stack roles and freelance projects.',
    links: [
      {
        label: 'Email',
        value: 'fawwazbayureksa@gmail.com',
        href: 'mailto:fawwazbayureksa@gmail.com',
        icon: 'fas fa-envelope',
      },
      {
        label: 'LinkedIn',
        value: 'Fawwaz Bayureksa',
        href: 'https://www.linkedin.com/in/fawwaz-bayureksa-406b891a3/',
        icon: 'fab fa-linkedin',
      },
      {
        label: 'GitHub',
        value: '@fawazbayureksa',
        href: 'https://github.com/fawazbayureksa/',
        icon: 'fab fa-github',
      },
      {
        label: 'GitLab',
        value: '@fawazbayureksa',
        href: 'https://gitlab.com/fawazbayureksa',
        icon: 'fab fa-gitlab',
      },
      {
        label: 'WhatsApp',
        value: '+62 823-9441-8669',
        href: 'https://wa.me/6282394418669',
        icon: 'fab fa-whatsapp',
      },
    ],
  },
};
