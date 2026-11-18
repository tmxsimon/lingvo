import Menu from "../assets/icons/menu.svg?react";
import Globe from "../assets/icons/globe.svg?react";
import Settings from "../assets/icons/settings.svg?react";
import Change from "../assets/icons/change.svg?react";
import Dictionary from "../assets/icons/dictionary.svg?react";
import Plus from "../assets/icons/plus.svg?react";
import Close from "../assets/icons/close.svg?react";
import List from "../assets/icons/list.svg?react";
import Cards from "../assets/icons/cards.svg?react";
import Flippers from "../assets/icons/flippers.svg?react";
import ArrowLeft from "../assets/icons/arrow-left.svg?react";
import ArrowRight from "../assets/icons/arrow-right.svg?react";
import Info from "../assets/icons/info.svg?react";
import Sun from "../assets/icons/sun.svg?react";
import Moon from "../assets/icons/moon.svg?react";
import Languages from "../assets/icons/languages.svg?react";
import Grip from "../assets/icons/grip.svg?react";
import Notes from "../assets/icons/notes.svg?react";
import ArrowUpDown from "../assets/icons/arrow-up-down.svg?react";
import ArrowDownUp from "../assets/icons/arrow-down-up.svg?react";
import User from "../assets/icons/user.svg?react";
import SignIn from "../assets/icons/sign-in.svg?react";
import SignUp from "../assets/icons/sign-up.svg?react";
import SignOut from "../assets/icons/sign-out.svg?react";
import Play from "../assets/icons/play.svg?react";
import Pause from "../assets/icons/pause.svg?react";
import Search from "../assets/icons/search.svg?react";
import Friends from "../assets/icons/friends.svg?react";
import Users from "../assets/icons/users.svg?react";
import LogoLight from "../assets/icons/logo-light.svg?react";
import LogoDark from "../assets/icons/logo-dark.svg?react";
import Courses from "../assets/icons/courses.svg?react";

import English from "../assets/icons/flags/en-US.svg?react";
import Czech from "../assets/icons/flags/cs-CZ.svg?react";
import Russian from "../assets/icons/flags/ru-RU.svg?react";

export type iconsType = keyof typeof ICONS;

const ICONS = {
  // Common
  menu: Menu,
  plus: Plus,
  close: Close,
  globe: Globe,
  settings: Settings,
  change: Change,
  dictionary: Dictionary,
  list: List,
  cards: Cards,
  flippers: Flippers,
  arrowLeft: ArrowLeft,
  arrowRight: ArrowRight,
  info: Info,
  sun: Sun,
  moon: Moon,
  languages: Languages,
  grip: Grip,
  notes: Notes,
  arrowUpDown: ArrowUpDown,
  arrowDownUp: ArrowDownUp,
  user: User,
  signIn: SignIn,
  signUp: SignUp,
  signOut: SignOut,
  play: Play,
  pause: Pause,
  search: Search,
  friends: Friends,
  users: Users,
  logoLight: LogoLight,
  logoDark: LogoDark,
  courses: Courses,

  // Languages
  "en-US": English,
  "cs-CZ": Czech,
  "ru-RU": Russian,
};

export default ICONS;
