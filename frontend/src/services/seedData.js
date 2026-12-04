/**
 * frontend/src/services/seedData.js
 * Compact starter Belagavi campus profiles (4 members), live channel starters,
 * and verified Belagavi university/college event feeds.
 */

const nowMs = Date.now()
const daysFromNowIso = (days, hour = 10, minute = 0) => {
  const d = new Date(nowMs + days * 24 * 60 * 60 * 1000)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}
const hoursAgoIso = (hours) => new Date(nowMs - hours * 60 * 60 * 1000).toISOString()
const minsAgoIso = (mins) => new Date(nowMs - mins * 60 * 1000).toISOString()

export const SEED_PROFILES = [
  {
    username: 'alex_r',
    name: 'Alex Rivera',
    branch: 'Computer Science & Engineering',
    year: '3rd Year',
    college: 'KLE Technological University',
    headline: 'Building civic web tools & campus maps',
    bio: 'React + Python builder staying near Tilakwadi. Down for weekend hackathons and coffee.',
    avatarUrl: '',
    color: '#930400',
    interests: ['Hackathons', 'Urban Mobility', 'Open Source'],
    projects: [
      { title: 'Bus & Campus Route Mesh', desc: 'Commute estimator across CBT, Tilakwadi & Udyambag.', link: 'https://github.com/zvi-py/UrbanPluse' },
    ],
    experience: [
      { role: 'Frontend Lead', org: 'Campus Coding Guild', period: '2025 – Present' },
    ],
    achievements: ['Civic Hackathon Finalist'],
    openToCollaborate: true,
    role: 'admin',
    online: false,
    createdAt: daysFromNowIso(-30),
  },
  {
    username: 'maya_lin',
    name: 'Maya Lin',
    branch: 'AI & Data Science',
    year: '3rd Year',
    college: 'SGBIT Belagavi',
    headline: 'ML & environmental data explorer',
    bio: 'Exploring air-quality forecasting and quiet study spots around Belagavi.',
    avatarUrl: '',
    color: '#9A243F',
    interests: ['Machine Learning', 'Climate Tech', 'Quiet Cafes'],
    projects: [
      { title: 'AQI Anomaly Watch', desc: 'Local air-quality alert pipeline for student zones.', link: 'https://github.com/zvi-py/UrbanPluse' },
    ],
    experience: [],
    achievements: ['Top 5 SIH Internal Round'],
    openToCollaborate: true,
    role: 'moderator',
    online: false,
    createdAt: daysFromNowIso(-24),
  },
  {
    username: 'liam_c',
    name: 'Liam Carter',
    branch: 'Robotics & Automation',
    year: '4th Year',
    college: 'KLS Gogte Institute of Technology (GIT)',
    headline: 'ROS2 robotics & embedded telemetry',
    bio: 'Working on sensor meshes at Udyambag and evening runs near Camp.',
    avatarUrl: '',
    color: '#265B9A',
    interests: ['Robotics', 'Hardware', 'Running'],
    projects: [
      { title: 'Campus Rover Mk2', desc: 'Autonomous SLAM rover platform.', link: 'https://github.com/zvi-py/UrbanPluse' },
    ],
    experience: [],
    achievements: ['State Robotics Challenge Winner'],
    openToCollaborate: true,
    role: 'member',
    online: false,
    createdAt: daysFromNowIso(-20),
  },
  {
    username: 'noah_k',
    name: 'Noah Kim',
    branch: 'Information Science',
    year: '2nd Year',
    college: 'Lingaraj College Campus',
    headline: 'Product designer & frontend builder',
    bio: 'Designing clean UI systems and organizing photo walks in Camp & Hindwadi.',
    avatarUrl: '',
    color: '#5D673B',
    interests: ['Design', 'Photography', 'Coffee'],
    projects: [],
    experience: [],
    achievements: ['Best UI Award — Campus Sprint'],
    openToCollaborate: true,
    role: 'member',
    online: false,
    createdAt: daysFromNowIso(-14),
  },
]

export const SEED_FOLLOWS = [
  { follower: 'alex_r', following: 'maya_lin' },
  { follower: 'maya_lin', following: 'alex_r' },
  { follower: 'liam_c', following: 'alex_r' },
  { follower: 'noah_k', following: 'maya_lin' },
]

export const SEED_EVENTS = [
  {
    id: 'BELAGAVI-KLETECH-PORTAL',
    title: 'KLE Tech Belagavi — Campus Events & Fests Feed',
    category: 'Fest',
    start_datetime: daysFromNowIso(2, 10, 0),
    end_datetime: daysFromNowIso(30, 18, 0),
    area: 'Udyambag',
    venue: 'KLE Technological University, Belagavi',
    lat: 15.853,
    lng: 74.501,
    organiser: 'KLE Technological University',
    description: 'Specific KLE Tech Belagavi events, Pleiades & campus festival announcements (#kletech #belagavievents).',
    link: 'https://www.kletech.ac.in/happenings/events',
    hashtags: ['kletech', 'klepleiades', 'belagavievents'],
    image: '',
    price_type: 'free',
    price_amount: 0,
    source: 'Campus',
    expected_size: 'large',
    expected_attendance: 1500,
    status: 'approved',
    submitted_by: 'alex_r',
    interested_users: ['alex_r'],
  },
  {
    id: 'BELAGAVI-KLSGIT-PORTAL',
    title: 'KLS GIT Belagavi — AURA Fest & Student Chapters',
    category: 'Fest',
    start_datetime: daysFromNowIso(3, 9, 30),
    end_datetime: daysFromNowIso(30, 18, 0),
    area: 'Udyambag',
    venue: 'KLS GIT Campus, Udyambag, Belagavi',
    lat: 15.8178,
    lng: 74.4878,
    organiser: 'KLS GIT Belagavi',
    description: 'Official KLS GIT AURA festival showcase & IEEE/CSI chapter events (#aurabelagavi #klsgit).',
    link: 'https://git.edu/campus-life/aura',
    hashtags: ['aurabelagavi', 'klsgit', 'belagavievents'],
    image: '',
    price_type: 'free',
    price_amount: 0,
    source: 'Campus',
    expected_size: 'large',
    expected_attendance: 1200,
    status: 'approved',
    submitted_by: 'liam_c',
    interested_users: ['liam_c'],
  },
  {
    id: 'BELAGAVI-VTU-PORTAL',
    title: 'VTU Jnana Sangama Belagavi — Workshops, Conferences & FDPs',
    category: 'Talk/Seminar',
    start_datetime: daysFromNowIso(1, 10, 0),
    end_datetime: daysFromNowIso(30, 18, 0),
    area: 'Machhe',
    venue: 'VTU Jnana Sangama Campus, Belagavi',
    lat: 15.7785,
    lng: 74.4622,
    organiser: 'Visvesvaraya Technological University',
    description: 'Direct VTU Belagavi workshops, conferences & technical convention circulars (#vtubelagavi #vtuconventions).',
    link: 'https://vtu.ac.in/en/category/workshop-seminar-conference-fdp/',
    hashtags: ['vtubelagavi', 'vtujnanasangama', 'belagavi'],
    image: '',
    price_type: 'free',
    price_amount: 0,
    source: 'Campus',
    expected_size: 'large',
    expected_attendance: 2000,
    status: 'approved',
    submitted_by: 'alex_r',
    interested_users: [],
  },
  {
    id: 'BELAGAVI-SGBIT-PORTAL',
    title: 'SGBIT Belagavi — Samveekshana & Campus Events',
    category: 'Hackathon',
    start_datetime: daysFromNowIso(2, 10, 0),
    end_datetime: daysFromNowIso(30, 18, 0),
    area: 'Shivabasava Nagar',
    venue: 'S.G. Balekundri Institute of Technology, Belagavi',
    lat: 15.8692,
    lng: 74.5138,
    organiser: 'SGBIT Belagavi',
    description: 'Direct SGBIT Belagavi event listings & Samveekshana national fest updates (#samveekshana #sgbit).',
    link: 'https://sgbit.edu.in/event',
    hashtags: ['samveekshana', 'sgbit', 'belagavievents'],
    image: '',
    price_type: 'free',
    price_amount: 0,
    source: 'Campus',
    expected_size: 'medium',
    expected_attendance: 600,
    status: 'approved',
    submitted_by: 'maya_lin',
    interested_users: ['maya_lin'],
  },
]

export const SEED_POSTS = [
  {
    id: 'post-201',
    author_username: 'alex_r',
    type: 'project',
    title: 'Looking for 1 UI/React partner for campus transit & carpool prototype',
    body: 'Building a quick carpool & bus timing matcher across Tilakwadi, Udyambag, and Machhe. Need one React/CSS collaborator this week.',
    area: 'Udyambag',
    venue: 'KLE Technological University Campus',
    lat: 15.853,
    lng: 74.501,
    event_time: daysFromNowIso(3, 15, 0),
    tags: ['react', 'civic', 'hackathon'],
    status: 'open',
    meta: {
      projectTitle: 'Campus Commute Mesh',
      commitment: '5 hrs/week',
      mode: 'Hybrid',
    },
    created_at: hoursAgoIso(4),
  },
  {
    id: 'post-202',
    author_username: 'maya_lin',
    type: 'meetup',
    title: 'Quiet study sprint near KLE Tech / Camp this weekend',
    body: 'Organizing a calm 2-hour coding & ML study circle. Drop a reply or DM if you want to join.',
    area: 'Camp',
    venue: 'Camp Library Wing',
    lat: 15.8505,
    lng: 74.4875,
    event_time: daysFromNowIso(2, 14, 0),
    tags: ['study', 'ml', 'meetup'],
    status: 'open',
    meta: { purpose: 'study', groupSize: 4, spotsLeft: 2 },
    created_at: hoursAgoIso(7),
  },
  {
    id: 'post-203',
    author_username: 'noah_k',
    type: 'ask',
    title: 'Best cafes with power outlets around Tilakwadi or Camp?',
    body: 'Looking for a calm public cafe to work for a couple of hours with decent Wi-Fi.',
    area: 'Tilakwadi',
    venue: 'Tilakwadi Cross',
    lat: 15.838,
    lng: 74.508,
    event_time: null,
    tags: ['cafes', 'quiet-spots'],
    status: 'open',
    meta: {},
    created_at: hoursAgoIso(11),
  },
]

export const SEED_COMMENTS = [
  {
    id: 'cmt-201',
    post_id: 'post-203',
    author_username: 'maya_lin',
    body: 'City Central Library reading wing and the Camp Club Road study cafe are both super quiet in the afternoon.',
    created_at: hoursAgoIso(6),
  },
]

export const SEED_LIKES = [
  { post_id: 'post-201', username: 'maya_lin' },
  { post_id: 'post-202', username: 'alex_r' },
]

export const SEED_ROOMS = [
  { id: 'general', slug: 'general', name: '#general', topic: 'Campus life, introductions & everyday Belagavi chat', isAutoEvent: false },
  { id: 'hackathons', slug: 'hackathons', name: '#hackathons', topic: 'Find teammates, share Unstop links & hackathon prep', isAutoEvent: false },
  { id: 'study-groups', slug: 'study-groups', name: '#study-groups', topic: 'Quiet study spots, notes & exam circles', isAutoEvent: false },
  { id: 'belagavi-hangouts', slug: 'belagavi-hangouts', name: '#belagavi-hangouts', topic: 'Coffee walks, fort trails & weekend plans', isAutoEvent: false },
]

export const SEED_ROOM_MESSAGES = [
  {
    id: 'rmsg-201',
    room_id: 'general',
    author_username: 'alex_r',
    body: 'Welcome to Belagavi Server! Hop into #hackathons or #study-groups to find peers nearby.',
    reply_to_id: null,
    reactions: { '👋': ['maya_lin', 'liam_c'] },
    created_at: hoursAgoIso(4),
  },
  {
    id: 'rmsg-202',
    room_id: 'general',
    author_username: 'maya_lin',
    body: 'Tip: You can create new channels anytime with +, react to messages, or search @friends in the sidebar.',
    reply_to_id: 'rmsg-201',
    reactions: { '✅': ['alex_r'] },
    created_at: hoursAgoIso(3),
  },
  {
    id: 'rmsg-203',
    room_id: 'hackathons',
    author_username: 'liam_c',
    body: 'Check Belagavi Events for live Unstop hackathons and SGBIT Samveekshana updates.',
    reply_to_id: null,
    reactions: {},
    created_at: hoursAgoIso(2),
  },
]

export const SEED_DM_THREADS = [
  {
    id: 'dm-alex_r-maya_lin',
    participants: ['alex_r', 'maya_lin'],
    last_message: 'See you at Camp Library at 2 PM!',
    last_message_at: minsAgoIso(28),
  },
]

export const SEED_DM_MESSAGES = [
  {
    id: 'dmm-201',
    thread_id: 'dm-alex_r-maya_lin',
    sender_username: 'maya_lin',
    recipient_username: 'alex_r',
    body: 'See you at Camp Library at 2 PM!',
    read: true,
    created_at: minsAgoIso(28),
  },
]

export const SEED_NOTIFICATIONS = []
