import {ShareSummary} from './src/components/ShareSummary';
import {installUrl,inviteCodeFromUrl,summary} from './src/features/sharing';
import {useReminder} from './src/hooks/useReminder';
import {Linking, AppState} from 'react-native';
import {slotFor, videoDelay, VIDEO_EXPIRES} from './src/adPolicy';
import {useAdViewport} from './src/hooks/useAdViewport';
import {light as C, dark, F, usePalette} from './src/theme/tokens';
import {lightStyles as styles,lightStyles as baseStyles, darkStyles} from './src/theme/styles';
import {useReducedMotion} from './src/hooks/useReducedMotion';
import { Estedad_400Regular } from '@expo-google-fonts/estedad/400Regular';
import { Estedad_500Medium } from '@expo-google-fonts/estedad/500Medium';
import { Estedad_600SemiBold } from '@expo-google-fonts/estedad/600SemiBold';
import { Estedad_700Bold } from '@expo-google-fonts/estedad/700Bold';
import { Estedad_800ExtraBold } from '@expo-google-fonts/estedad/800ExtraBold';
import { Estedad_900Black } from '@expo-google-fonts/estedad/900Black';
import { useFonts } from '@expo-google-fonts/estedad/useFonts';
import * as Haptics from 'expo-haptics';
import { randomUUID } from 'expo-crypto';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import appConfig from './app.json';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import ArrowRightIcon from 'lucide-react-native/icons/arrow-right';
import BedDoubleIcon from 'lucide-react-native/icons/bed-double';
import BellIcon from 'lucide-react-native/icons/bell';
import CarFrontIcon from 'lucide-react-native/icons/car-front';
import CheckIcon from 'lucide-react-native/icons/check';
import ChevronLeftIcon from 'lucide-react-native/icons/chevron-left';
import HandCoinsIcon from 'lucide-react-native/icons/hand-coins';
import HomeIcon from 'lucide-react-native/icons/house';
import PencilIcon from 'lucide-react-native/icons/pencil';
import PartyPopperIcon from 'lucide-react-native/icons/party-popper';
import PlusIcon from 'lucide-react-native/icons/plus';
import CopyIcon from 'lucide-react-native/icons/copy';
import ReceiptTextIcon from 'lucide-react-native/icons/receipt-text';
import LogOutIcon from 'lucide-react-native/icons/log-out';
import ShoppingBasketIcon from 'lucide-react-native/icons/shopping-basket';
import SparklesIcon from 'lucide-react-native/icons/sparkles';
import UtensilsIcon from 'lucide-react-native/icons/utensils';
import UsersIcon from 'lucide-react-native/icons/users';
import UserPlusIcon from 'lucide-react-native/icons/user-plus';
import Trash2Icon from 'lucide-react-native/icons/trash-2';
import AlertTriangleIcon from 'lucide-react-native/icons/triangle-alert';
import WalletCardsIcon from 'lucide-react-native/icons/wallet-cards';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import XIcon from 'lucide-react-native/icons/x';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  Share,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextProps,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  allocateByWeight,
  applySettlementPayments,
  calculateBalances, ledgerComplete, restorePeople,
  createSettlement,
  isFromLastWeek,
  matchAllocationParticipants,
  type Expense,
  type ExpenseCategory,
  type Member,
  type SettlementPayment,
  type Transfer,
} from './src/settlement';
import { startAnalytics, track, trackFailure } from './src/analytics';
import { AuthGate } from './src/AuthGate';
import { friendlyError } from './src/errors';
import { displayablePhone, toIranPhone, toLatinDigits } from './src/phone';
import { supabase, isLocalWebPreview } from './src/supabase';
import {
  type AdDiagnostics,
  getAdDiagnostics,
  preloadExpenseInterstitial,
  reportNativeAdClick,
  retryAds,
  showExpenseInterstitial,
} from './src/tapsellAds';
import {
  addOnlineGuest,
  completeOnlineStory,
  saveOnlineExpense,
  createOnlineStory,
  joinOnlineStory,
  loadOnlineStories,
  recordOnlinePayment,
  subscribeToStoryChanges,
  updateOnlineMember,
  deleteOnlineStory,
  deleteOnlineGuest,

  deleteOnlineExpense,
  loadStoryMemberCards,
} from './src/storyRepository';

// Imported one file at a time rather than from the package index. Metro does
// not tree-shake, so `import * as LucideIcons` put all 1777 icons in the
// bundle to use 25 of them.
//
// The cast is the same workaround as before: react-native-svg 15.12, which
// SDK 54 pins, has recursive icon prop types that overflow TypeScript 5.9 on
// newer Node runtimes. Runtime props are unchanged.
const {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Bell,
  CarFront,
  Check,
  ChevronLeft,
  HandCoins,
  Home,
  Pencil,
  PartyPopper,
  Plus,
  Copy,
  ReceiptText,
  LogOut,
  ShoppingBasket,
  Sparkles,
  Utensils,
  Users,
  UserPlus,
  Trash2,
  AlertTriangle,
  WalletCards,
  UserRound,
  X,
} = {
  ArrowLeft: ArrowLeftIcon,
  ArrowRight: ArrowRightIcon,
  BedDouble: BedDoubleIcon,
  Bell: BellIcon,
  CarFront: CarFrontIcon,
  Check: CheckIcon,
  ChevronLeft: ChevronLeftIcon,
  HandCoins: HandCoinsIcon,
  Home: HomeIcon,
  Pencil: PencilIcon,
  PartyPopper: PartyPopperIcon,
  Plus: PlusIcon,
  Copy: CopyIcon,
  ReceiptText: ReceiptTextIcon,
  LogOut: LogOutIcon,
  ShoppingBasket: ShoppingBasketIcon,
  Sparkles: SparklesIcon,
  Utensils: UtensilsIcon,
  Users: UsersIcon,
  UserPlus: UserPlusIcon,
  Trash2: Trash2Icon,
  AlertTriangle: AlertTriangleIcon,
  WalletCards: WalletCardsIcon,
  UserRound: UserRoundIcon,
  X: XIcon,
} as Record<string, any>;

const AVATAR_COLORS = ['#6652D9', '#FF7A6B', '#4FC7A4', '#F0A83A', '#4E82D8', '#A95AC2'];
// Prevents Number() overflow and unreadable layouts from pasted digit strings.
const MAX_AMOUNT_DIGITS = 12;

const CATEGORIES = [
  { id: 'food' as const, label: 'غذا', Icon: Utensils, color: '#E85F50', bg: C.coralPale },
  { id: 'stay' as const, label: 'اقامت', Icon: BedDouble, color: '#5946C8', bg: C.purplePale },
  { id: 'transport' as const, label: 'رفت‌وآمد', Icon: CarFront, color: '#168568', bg: C.mintPale },
  { id: 'shopping' as const, label: 'خرید', Icon: ShoppingBasket, color: '#B3770E', bg: C.yellowPale },
  { id: 'fun' as const, label: 'تفریح', Icon: PartyPopper, color: '#A84477', bg: '#FBE8F2' },
];

type SplitMode = 'equal' | 'custom' | 'itemized';

type ExpensePerson = {
  id: string;
  memberId: string;
  name: string;
  accountName: string;
};

type AccountNotification = {
  id: string;
  story: Story;
  type: 'debt' | 'credit';
  personName: string;
  amount: number;
};

type Story = {
  id: string;
  name: string;
  template: (typeof STORY_TEMPLATES)[number]['id'];
  members: Member[];
  expenses: Expense[];
  payments: SettlementPayment[];
  status: 'active' | 'completed';
  completedAt?: string;
  ownerId?: string;
  inviteCode?: string;
};

const STORY_TEMPLATES = [
  { id: 'restaurant', label: 'رستوران و کافه', emoji: '🍽️' },
  { id: 'trip', label: 'سفر', emoji: '🧳' },
  { id: 'cooking', label: 'دورهمی و آشپزی', emoji: '🍳' },
  { id: 'shopping', label: 'خرید مشترک', emoji: '🛍️' },
  { id: 'other', label: 'سایر', emoji: '✨' },
] as const;

const faNumber = new Intl.NumberFormat('fa-IR');

/** Read from app.json so it can never drift from what was actually built. */
const APP_VERSION = appConfig.expo.version;

/** Persian digits for a string that is not a number, like "1.27.0". */
function faDigits(value: string) {
  return value.replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
}

/**
 * Every failure the reader is told about is also reported. A funnel only
 * says where people stop, never what stopped them, and the fallback string
 * is already unique per call site, so it doubles as the label.
 */
function reportedError(error: unknown, fallback: string, action: string) {
  trackFailure(action, error);
  return friendlyError(error, fallback);
}

function AppText({ style, ...props }: TextProps) {
  const palette=usePalette();
  return <Text {...props} style={[styles.defaultText,{color:palette.ink},style]} />;
}

/**
 * The app runs edge-to-edge, and Android ignores `adjustResize` for edge-to-edge
 * windows (API 30+, enforced on Android 15). The window therefore never shrinks
 * when the keyboard opens, which made `KeyboardAvoidingView` subtract a keyboard
 * height that the layout had not actually lost — it collapsed sheets to nothing
 * and left a transparent modal swallowing every touch.
 *
 * Instead we read the keyboard height from the keyboard events themselves and
 * apply it as padding. If a device *does* still resize its window (older
 * Android without edge-to-edge), that height is already gone from the layout,
 * so we subtract whatever the window shrank by and never compensate twice.
 */
function useKeyboardInset() {
  const { height: windowHeight } = useWindowDimensions();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const unobstructedHeight = useRef(windowHeight);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates?.height ?? 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (keyboardHeight === 0) unobstructedHeight.current = windowHeight;
  }, [keyboardHeight, windowHeight]);

  const windowShrankBy = Math.max(0, unobstructedHeight.current - windowHeight);
  return {
    keyboardVisible: keyboardHeight > 0,
    keyboardInset: Math.max(0, Math.round(keyboardHeight - windowShrankBy)),
    windowHeight,
  };
}

function formatMoney(amount: number) {
  return `${faNumber.format(Math.round(amount))} تومان`;
}

/** Card numbers are read aloud in groups of four, so display them that way. */
function formatCardNumber(card: string) {
  return card.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

function initials(name: string) {
  return name.trim().slice(0, 1) || '؟';
}

function normalizeDigits(value: string) {
  const persian = '۰۱۲۳۴۵۶۷۸۹';
  const arabic = '٠١٢٣٤٥٦٧٨٩';
  return value
    .replace(/[۰-۹]/g, (digit) => String(persian.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(arabic.indexOf(digit)))
    .replace(/[^0-9]/g, '');
}

function parseHouseholdNames(value: string) {
  return value.split(/[\n,،]+/).map((name) => name.trim()).filter(Boolean).slice(0, 20);
}

function categoryInfo(category?: ExpenseCategory) {
  return CATEGORIES.find((item) => item.id === category) ?? {
    id: 'other' as const,
    label: 'سایر',
    Icon: ReceiptText,
    color: C.purple,
    bg: C.purplePale,
  };
}

/**
 * Saving goes to the server, and on a slow connection that is long enough for
 * someone to decide the app is broken and press again. A button that is
 * waiting says so by swapping its icon for a spinner.
 */
function ButtonBusy({ busy, color = '#FFFFFF', children }: { busy: boolean; color?: string; children: ReactNode }) {
  if (busy) return <ActivityIndicator size="small" color={color} />;
  return <>{children}</>;
}

function Avatar({ member, size = 42, border = false }: { member?: Member; size?: number; border?: boolean }) {
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size * 0.36, backgroundColor: member?.color ?? C.purple },
        border && styles.avatarBorder,
      ]}
    >
      <AppText style={[styles.avatarText, { fontSize: size * 0.37 }]}>{initials(member?.name ?? '')}</AppText>
    </View>
  );
}

function CategoryBadge({ category, size = 48 }: { category?: ExpenseCategory; size?: number }) {
  const meta = categoryInfo(category);
  const Icon = meta.Icon;
  return (
    <View style={[styles.categoryBadge, { width: size, height: size, borderRadius: size * 0.34, backgroundColor: meta.bg }]}>
      <Icon size={size * 0.45} color={meta.color} strokeWidth={2.4} />
    </View>
  );
}

function useSheetMetrics(sheet: 'expense'|'story'|'member'|'join'|'edit', open: boolean,
  committed: {current: Record<string,boolean>}, params: Record<string,number> = {}) {
  const active = useRef('');
  useEffect(() => {
    if (open && !active.current) {
      committed.current[sheet] = false;
      active.current = 'f' + Math.random().toString(36).slice(2, 8).padEnd(6,'x') + Math.random().toString(36).slice(2,8).padEnd(6,'x');
      track('sheet_opened', {sheet,flow:active.current,...params});
      if (sheet === 'story') track('story_creation_started');
    } else if (!open && active.current) {
      const flow=active.current;
      active.current='';
      if (!committed.current[sheet]) track('sheet_abandoned',{sheet,flow});
      track('sheet_result',{sheet,flow,outcome:committed.current[sheet]?'committed':'cancelled'});
    }
  },[open,sheet]);
}

function DongoApp() {
  const C=usePalette();
  const styles=C===dark ? darkStyles : baseStyles;
  const reduceMotion=useReducedMotion();
  const {width:screenWidth,fontScale}=useWindowDimensions();
  const compact=screenWidth<365 || fontScale>1.2;
  const [example,setExample]=useState(false);
  const [detailsOpen,setDetailsOpen]=useState(false);
  const companionsRef=useRef<Array<TextInput|null>>([]);

  const insets = useSafeAreaInsets();
  const { keyboardVisible, keyboardInset, windowHeight } = useKeyboardInset();
  const [videoOpportunity, setVideoOpportunity] = useState<{story: string; at: number} | null>(null);

  // Edge-to-edge means the system navigation bar sits on top of the app, so the
  // bottom inset has to be reserved by hand or content hides underneath it.
  // When the keyboard is up it already covers that area, so take the larger of
  // the two rather than stacking them.
  const bottomInset = Math.max(keyboardInset, insets.bottom);
  // Sheets are anchored to the bottom, so they have to give the keyboard its
  // space explicitly; a fixed height keeps the internal ScrollView scrollable
  // instead of letting percentage heights re-resolve on every keyboard frame.
  const sheetHeight = Math.round(Math.min(windowHeight * 0.92, windowHeight - bottomInset));
  const [fontsLoaded] = useFonts({
    Estedad_400Regular,
    Estedad_500Medium,
    Estedad_600SemiBold,
    Estedad_700Bold,
    Estedad_800ExtraBold,
    Estedad_900Black,
  });
  const [storyName, setStoryName] = useState('');
  const [storyId, setStoryId] = useState('');
  const [stories, setStories] = useState<Story[]>([]);
  const [storiesLoading, setStoriesLoading] = useState(true);
  const [storiesError, setStoriesError] = useState('');
  const [storyTemplate, setStoryTemplate] = useState<(typeof STORY_TEMPLATES)[number]['id']>('restaurant');
  const [newStoryTemplate, setNewStoryTemplate] = useState<(typeof STORY_TEMPLATES)[number]['id']>('restaurant');
  const [storyModal, setStoryModal] = useState(false);
  const [storySwitcher, setStorySwitcher] = useState(false);
  const [finishModal, setFinishModal] = useState(false);
  const [notificationsModal, setNotificationsModal] = useState(false);
  const [expenseDetailsModal, setExpenseDetailsModal] = useState(false);
  const [storiesHome, setStoriesHome] = useState(false);
  const [newStoryName, setNewStoryName] = useState('');
  const [familyInfoModal, setFamilyInfoModal] = useState(false);
  // Creating a story used to produce a story of one, and the only way to add
  // the other people was a small text button on the home screen afterwards.
  // Testers read "ماجرای جدید" as "set up this outing" and expected to list
  // everyone right there; landing on a story with just themselves in it read as
  // "everybody has to install this first", which is exactly what it is not.
  // So the sheet is a two-step wizard now and step two is the guest list.
  const [storyStep, setStoryStep] = useState<1 | 2>(1);
  // Two ways an outing splits, asked once at the top of step two instead of
  // per person afterwards: everyone pays for themselves, or one person per
  // family pays for the people under them.
  const [splitByFamily, setSplitByFamily] = useState(false);
  const [newCompanions, setNewCompanions] = useState<{ name: string; subs: string[] }[]>([]);
  const [ownerSubNames, setOwnerSubNames] = useState<string[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [payments, setPayments] = useState<SettlementPayment[]>([]);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deleteExpenseTarget, setDeleteExpenseTarget] = useState<Expense | null>(null);
  const [expenseFilter, setExpenseFilter] = useState<'all' | 'week' | 'mine'>('all');
  const [tab, setTab] = useState<'home' | 'expenses' | 'settlement' | 'account'>('home');
  const [expenseModal, setExpenseModal] = useState(false);
  const [memberModal, setMemberModal] = useState(false);
  const [editMemberModal, setEditMemberModal] = useState(false);
  const [deleteStoryModal, setDeleteStoryModal] = useState(false);
  const [signOutModal, setSignOutModal] = useState(false);
  const [deleteMemberTarget, setDeleteMemberTarget] = useState<Member | null>(null);
  const [memberMode, setMemberMode] = useState<'guest' | 'invite'>('guest');
  const [joinModal, setJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinUnits, setJoinUnits] = useState('1');
  const [joinHouseholdNameInputs, setJoinHouseholdNameInputs] = useState<string[]>([]);
  const [joinFamilyOpen, setJoinFamilyOpen] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [payerId, setPayerId] = useState('');
  const [selectedPersonIds, setSelectedPersonIds] = useState<string[]>([]);
  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  // Almost every real expense is split equally, but the three split modes were
  // always on screen, so every user had to read and rule out two of them before
  // reaching the part they needed. They live behind a question now.
  const [splitOptionsOpen, setSplitOptionsOpen] = useState(false);
  const [shareInputs, setShareInputs] = useState<Record<string, string>>({});
  const [itemLabels, setItemLabels] = useState<Record<string, string>>({});
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberUnits, setNewMemberUnits] = useState('1');
  const [newHouseholdNameInputs, setNewHouseholdNameInputs] = useState<string[]>([]);
  // Adding one person is the common case; the household fields used to be part
  // of the form whether or not anybody had a household.
  const [newMemberFamilyOpen, setNewMemberFamilyOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [editMemberName, setEditMemberName] = useState('');
  const [editMemberUnits, setEditMemberUnits] = useState('1');
  const [editHouseholdNameInputs, setEditHouseholdNameInputs] = useState<string[]>([]);
  const activeStoryIdRef = useRef('');
  // Mirrors expenseModal for the realtime sync callback, which is registered
  // once and therefore only ever sees the first render's state.
  const expenseModalRef = useRef(false);
  // Set when a sheet's action succeeds, so closing it afterwards is not
  // counted as walking away.
  const sheetCommitted = useRef<Record<string, boolean>>({});
  const [toast, setToast] = useState('');
  // A failure needs longer on screen than a confirmation, and it should not be
  // announced with the same green tick that means "done".
  const [toastTone, setToastTone] = useState<'ok' | 'error'>('ok');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [sharing,setSharing]=useState(false);
  const paymentKey=useRef('');
  const [pendingTransfer, setPendingTransfer] = useState<Transfer | null>(null);
  const [accountName, setAccountName] = useState('');
  const [accountCardNumber, setAccountCardNumber] = useState('');
  // What the server has, as opposed to what is currently in the input. The
  // settlement prompt keys off this: keying it off the input made the whole
  // prompt vanish on the first keystroke, before it could be saved.
  const [savedCardNumber, setSavedCardNumber] = useState('');
  const [accountPhone, setAccountPhone] = useState('');
  // Linking a phone to an account that started anonymously, so the data can be
  // recovered on another device. Optional — the app works fine without it.
  const [phoneStage, setPhoneStage] = useState<'idle' | 'code'>('idle');
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [phonePending, setPhonePending] = useState('');
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const [phoneOtpExpiresAt, setPhoneOtpExpiresAt] = useState<number | null>(null);
  const [phoneSecondsLeft, setPhoneSecondsLeft] = useState(0);
  const [accountLoading, setAccountLoading] = useState(true);
  const [accountSaving, setAccountSaving] = useState(false);
  const [accountError, setAccountError] = useState('');
  // An empty form after a failed read is indistinguishable from an account with
  // nothing in it, and saving that form deletes the card number that is really
  // still on the server. So a failed read gets its own screen.
  const [accountLoadFailed, setAccountLoadFailed] = useState(false);
  const cardRequest = useRef(0);
  const [cardsStory, setCardsStory] = useState('');
  const [memberCards, setMemberCards] = useState<Record<string, string>>({});
  // Absent cards and unread cards look identical in the map, and telling
  // somebody "he has not registered a card" sends them chasing the wrong person.
  const [memberCardsFailed, setMemberCardsFailed] = useState(false);
  // The settlement report is only meaningful once the cards have actually been
  // fetched; firing before that counted every card as missing.
  const [memberCardsLoaded, setMemberCardsLoaded] = useState(false);
  const lastSettlementReport = useRef('');
  // Hidden behind a long-press on the account header. Google's Android
  // downloads are blocked from Iran, so adb logcat is not reachable for the
  // people who need to know why an ad slot is empty.
  const [adPanelOpen, setAdPanelOpen] = useState(false);
  const [adInfo, setAdInfo] = useState<AdDiagnostics | null>(null);
  const lastBackPressAt = useRef(0);

  const expenseRequest = useRef('');
  const pendingWrite = useRef(false);
  const storyDraftId = useRef('');
  const pendingOpen = useRef('');
  const syncSeq = useRef(0);
  const complete = ledgerComplete(members, expenses, payments) && !storiesError;
  const balances = useMemo(() => applySettlementPayments(calculateBalances(members, expenses), payments), [members, expenses, payments]);
  const transfers = useMemo(() => createSettlement(balances), [balances]);
  const reminder=useReminder(storyId,complete && !transfers.length,showToast);
  const exactSettlement = balances.filter((balance) => balance.amount !== 0).length <= 12;
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const currentMember = members.find((member) => member.isMe) ?? members[0];
  const currentBalance = balances.find((balance) => balance.memberId === currentMember?.id)?.amount ?? 0;
  const numericAmount = Number(amount || 0);
  const expensePeople = useMemo<ExpensePerson[]>(() => members.flatMap((member) => {
    const count = Math.max(1, member.shareUnits ?? 1);
    const names = member.householdMembers?.filter(Boolean) ?? [];
    return Array.from({ length: count }, (_, index) => ({
      id: member.personIds?.[index] ?? `${member.id}::${index}`,
      memberId: member.id,
      name: names[index] || (count === 1 ? (member.isMe ? 'من' : member.name) : `نفر ${faNumber.format(index + 1)}`),
      accountName: member.isMe ? 'حساب من' : member.name,
    }));
  }), [members]);
  const selectedShareUnits = selectedPersonIds.length;
  const totalShareUnits = members.reduce((sum, member) => sum + Math.max(1, member.shareUnits ?? 1), 0);
  const equalAmounts = useMemo(() => new Map(allocateByWeight(numericAmount,
    expensePeople.filter(p=>selectedPersonIds.includes(p.id)).map(p=>({memberId:p.id,weight:1})))
    .map(a=>[a.memberId,a.amount])), [numericAmount,expensePeople,selectedPersonIds]);
  const sharePreview = selectedShareUnits ? Math.ceil(numericAmount / selectedShareUnits) : 0;
  const enteredShareTotal = expensePeople.reduce((sum, person) => sum + Number(shareInputs[person.id] || 0), 0);
  const hasValidShares = splitMode === 'equal'
    ? selectedPersonIds.length > 0
    : enteredShareTotal === numericAmount && enteredShareTotal > 0;
  // The field is labelled "دلخواه" and the sheet opens with a category name
  // already in it, so clearing it must not silently grey out the save button.
  const isExpenseValid = numericAmount > 0 && Boolean(payerId) && hasValidShares;
  /**
   * A greyed-out button with no explanation is where people give up. Whatever
   * is still missing is said in one line above it.
   */
  const expenseBlockReason = numericAmount <= 0
    ? 'اول مبلغ این خرج را وارد کن.'
    : !payerId
      ? 'مشخص کن چه کسی پرداخت کرده.'
      : splitMode === 'equal'
        ? (selectedPersonIds.length === 0 ? 'دست‌کم یک نفر را انتخاب کن؛ خرج باید بین کسی تقسیم شود.' : '')
        : enteredShareTotal !== numericAmount
          ? `جمع سهم‌ها الان ${formatMoney(enteredShareTotal)} است و باید دقیقاً ${formatMoney(numericAmount)} شود.`
          : '';
  const memberById = (id: string) => members.find((member) => member.id === id);
  const activeStory = stories.find((story) => story.id === storyId);
  const storyCompleted = activeStory?.status === 'completed';
  const canManageGuests = Boolean(activeStory?.ownerId && activeStory.ownerId === currentMember?.userId);
  const notificationItems = useMemo<AccountNotification[]>(() => stories.flatMap((story) => {
    if (!ledgerComplete(story.members,story.expenses,story.payments)) return [];
    const storyBalances = applySettlementPayments(
      calculateBalances(story.members, story.expenses),
      story.payments ?? [],
    );
    const me = story.members.find((member) => member.isMe);
    if (!me) return [];
    return createSettlement(storyBalances).flatMap<AccountNotification>((transfer, index) => {
      if (transfer.toId === me.id) {
        const debtor = story.members.find((member) => member.id === transfer.fromId);
        return [{ id: `${story.id}-credit-${index}`, story, type: 'credit', personName: debtor?.name ?? 'یک نفر', amount: transfer.amount }];
      }
      if (transfer.fromId === me.id) {
        const creditor = story.members.find((member) => member.id === transfer.toId);
        return [{ id: `${story.id}-debt-${index}`, story, type: 'debt', personName: creditor?.name ?? 'یک نفر', amount: transfer.amount }];
      }
      return [];
    });
  }), [stories]);
  const filteredExpenses = expenses.filter((expense) => {
    if (expenseFilter === 'mine') return expense.payerId === currentMember?.id;
    if (expenseFilter === 'week') return isFromLastWeek(expense);
    return true;
  });
  const filteredTotal = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);

  function hydrateActiveStory(story: Story) {
    if (activeStoryIdRef.current && activeStoryIdRef.current!==story.id) {
      setPendingTransfer(null);setSharing(false);setExpenseModal(false);expenseModalRef.current=false;
      setExpenseDetailsModal(false);setEditingExpense(null);setSelectedExpense(null);
    }
    activeStoryIdRef.current = story.id;
    setStoryId(story.id);
    setStoryName(story.name);
    setStoryTemplate(story.template);
    setMembers(story.members);
    setExpenses(story.expenses);
    setPayments(story.payments ?? []);
    const me = story.members.find((member) => member.isMe) ?? story.members[0];
    const people = story.members.flatMap((member) => Array.from(
      { length: Math.max(1, member.shareUnits ?? 1) },
      (_, index) => member.personIds?.[index] ?? `${member.id}::${index}`,
    ));
    // Every realtime change in the story runs this, and around a restaurant
    // table somebody else is adding an expense while you are still filling
    // yours in. Rebuilding the draft from scratch there re-ticked everyone you
    // had just unticked and moved the payer back to you — someone else's tap
    // silently rewriting the form under your fingers. Read from a ref because
    // the subscription callback closes over the first render.
    if (expenseModalRef.current) {
      const stillThere = new Set(people);
      setSelectedPersonIds((current) => current.filter((id) => stillThere.has(id)));
      setPayerId((current) => (story.members.some((member) => member.id === current) ? current : me?.id ?? ''));
      return;
    }
    setPayerId(me?.id ?? '');
    setSelectedPersonIds(people);
  }

  async function syncFromCloud(preferredStoryId?: string, openStory = false) {
    if (openStory && preferredStoryId) pendingOpen.current = preferredStoryId;
    const seq = ++syncSeq.current;
    setStoriesLoading(true);
    try {
      const onlineStories = await loadOnlineStories();
      if (seq !== syncSeq.current) return;
      setStoriesError('');
      setStories(onlineStories);
      const requested = pendingOpen.current;
      pendingOpen.current = '';
      const targetId = requested || preferredStoryId || activeStoryIdRef.current;
      const target = onlineStories.find((story) => story.id === targetId);
      if (target) hydrateActiveStory(target);
      if (requested && target) {
        setStoriesHome(false);
        setTab('home');
      } else if (!target && onlineStories.length > 0) {
        hydrateActiveStory(onlineStories[0]);
        setStoriesHome(true);
      } else if (onlineStories.length === 0) {
        activeStoryIdRef.current = '';
        setStoryId('');
        setStoryName('');
        setMembers([]);
        setExpenses([]);
        setPayments([]);
      }
      return target;
    } catch (error) {
      if (seq !== syncSeq.current) return;
      const message = reportedError(error, 'همگام‌سازی ماجراها ناموفق بود', 'sync');
      setStoriesError(message);
      showError(message);
    } finally {
      if (seq === syncSeq.current) setStoriesLoading(false);
    }
  }

  async function loadAccount() {
    if (!supabase) { setAccountLoading(false); return; }
    setAccountLoading(true);
    setAccountError('');
    setAccountLoadFailed(false);
    const { data: userData, error: userError } = await supabase.auth.getUser();
    const user = userData.user;
    if (userError || !user) {
      setAccountLoadFailed(true);
      setAccountLoading(false);
      return;
    }
    // One person on two devices should read as one person, not two.

    const [{ data: profile, error: profileError }, { data: paymentMethod, error: paymentError }] = await Promise.all([
      supabase.from('profiles').select('full_name, phone').eq('id', user.id).maybeSingle(),
      supabase.from('payment_methods').select('card_number').eq('user_id', user.id).maybeSingle(),
    ]);
    if (profileError || paymentError) {
      setAccountLoadFailed(true);
    } else {
      setAccountName(profile?.full_name ?? '');
      setAccountPhone(displayablePhone(profile?.phone ?? user.phone ?? ''));
      setAccountCardNumber(paymentMethod?.card_number ?? '');
      setSavedCardNumber(paymentMethod?.card_number ?? '');
    }
    setAccountLoading(false);
  }

  async function saveAccount() {
    if (!supabase || accountSaving) return;
    // Saving what was never read would write blanks over real values.
    if (accountLoadFailed) {
      setAccountError('اول باید اطلاعات حسابت خوانده شود؛ «تلاش دوباره» را بزن.');
      return;
    }
    const name = accountName.trim();
    const card = normalizeDigits(accountCardNumber);
    if (name.length < 2) {
      setAccountError('نام و نام خانوادگی اجباری است.');
      return;
    }
    if (card && card.length !== 16) {
      setAccountError('شماره کارت باید ۱۶ رقم باشد یا خالی بماند.');
      return;
    }
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;
    setAccountSaving(true);
    setAccountError('');
    const { error: profileError } = await supabase.from('profiles').upsert({
      id: userData.user.id,
      full_name: name,
      phone: accountPhone || userData.user.phone || `anonymous:${userData.user.id}`,
      updated_at: new Date().toISOString(),
    });
    if (profileError) {
      setAccountSaving(false);
      setAccountError('ذخیره اطلاعات انجام نشد.');
      return;
    }
    const { error: paymentError } = card
      ? await supabase.from('payment_methods').upsert({ user_id: userData.user.id, card_number: card, updated_at: new Date().toISOString() })
      : await supabase.from('payment_methods').delete().eq('user_id', userData.user.id);
    setAccountSaving(false);
    if (paymentError) {
      setAccountError('ذخیره شماره کارت انجام نشد.');
      return;
    }
    setSavedCardNumber(card);
    track('account_saved', { card: Boolean(card) });
    showToast(card ? 'شماره کارتت ذخیره شد' : 'اطلاعات حساب ذخیره شد');
    // Member names in every story come from the profile row, so refresh them
    // instead of leaving the old name on screen until the next unrelated sync.
    void syncFromCloud();
    void refreshMemberCards();
  }

  function phoneFailure(message: string) {
    const lower = message.toLowerCase();
    if (lower.includes('already') && (lower.includes('registered') || lower.includes('exists') || lower.includes('taken'))) {
      return 'این شماره قبلاً به حساب دیگری وصل شده. برای بازیابی آن حساب، از اپ خارج شو و با همین شماره وارد شو.';
    }
    if (lower.includes('unsupported phone provider') || lower.includes('sms')) {
      return 'ارسال پیامک روی سرور فعال نیست؛ فعلاً نمی‌شود شماره ثبت کرد.';
    }
    if (lower.includes('token') || lower.includes('otp') || lower.includes('expired')) {
      return 'کد واردشده درست نیست یا منقضی شده.';
    }
    if (lower.includes('rate')) return 'تعداد درخواست‌ها زیاد شد؛ کمی بعد دوباره تلاش کن.';
    // The SMS hook rejecting the phone-change payload. Reported by a store
    // reviewer as raw English, because this mapping had no case for it while
    // AuthGate's did. Says plainly that nothing the reader did is wrong and
    // that the app keeps working, so the screen is not a dead end.
    if (lower.includes('hook') || lower.includes('invalid payload')) {
      return 'ثبت شماره موقتاً از کار افتاده و مشکل از سمت ماست، نه تو. اپ بدون شماره هم کامل کار می‌کند؛ بعداً دوباره امتحان کن.';
    }
    if (lower.includes('network') || lower.includes('failed to fetch') || lower.includes('timeout')) {
      return 'به اینترنت وصل نیستی. اتصالت را چک کن و دوباره امتحان کن.';
    }
    if (lower.includes('duplicate') || lower.includes('unique')) {
      return 'این شماره قبلاً برای حساب دیگری ثبت شده است.';
    }
    return 'درخواست انجام نشد. کمی بعد دوباره تلاش کن.';
  }

  async function startPhoneLink() {
    if (!supabase || phoneBusy) return;
    const formatted = toIranPhone(phoneInput);
    if (!formatted) {
      setPhoneError('شماره موبایل را به شکل ۰۹۱۲۱۲۳۴۵۶۷ وارد کن.');
      return;
    }
    setPhoneBusy(true);
    setPhoneError('');
    const { error } = await supabase.auth.updateUser({ phone: formatted });
    setPhoneBusy(false);
    if (error) {
      setPhoneError(phoneFailure(error.message));
      return;
    }
    track('phone_link_started');
    setPhonePending(formatted);
    setPhoneOtp('');
    setPhoneOtpExpiresAt(Date.now() + 60_000);
    setPhoneSecondsLeft(60);
    setPhoneStage('code');
  }

  async function confirmPhoneLink() {
    if (!supabase || phoneBusy) return;
    const token = toLatinDigits(phoneOtp);
    if (token.length !== 6) {
      setPhoneError('کد شش‌رقمی را کامل وارد کن.');
      return;
    }
    setPhoneBusy(true);
    setPhoneError('');
    // 'phone_change' is the flow for attaching a number to an existing account,
    // including one that started out anonymous.
    const { error } = await supabase.auth.verifyOtp({ phone: phonePending, token, type: 'phone_change' });
    if (error) {
      setPhoneBusy(false);
      setPhoneError(phoneFailure(error.message));
      return;
    }
    // The profile row still carries the synthetic anonymous phone, so move it
    // over too — that is what other members' devices read.
    const { data: userData } = await supabase.auth.getUser();
    if (userData.user) {
      const { error: profileError } = await supabase.from('profiles').upsert({
        id: userData.user.id,
        full_name: accountName.trim() || 'من',
        phone: phonePending,
        updated_at: new Date().toISOString(),
      });
      if (profileError) {
        setPhoneBusy(false);
        setPhoneError(phoneFailure(profileError.message));
        return;
      }
    }
    setPhoneBusy(false);
    track('phone_link_confirmed');
    setAccountPhone(phonePending);
    setPhoneStage('idle');
    setPhoneInput('');
    setPhoneOtp('');
    setPhonePending('');
    setPhoneOtpExpiresAt(null);
    showToast('شماره موبایلت ثبت شد؛ حالا اطلاعاتت قابل بازیابی است');
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function cancelPhoneLink() {
    setPhoneStage('idle');
    setPhoneOtp('');
    setPhonePending('');
    setPhoneError('');
    setPhoneOtpExpiresAt(null);
    setPhoneSecondsLeft(0);
  }

  async function signOut() {
    if (!supabase || cloudBusy) return;
    setCloudBusy(true);
    const { error } = await supabase.auth.signOut();
    setCloudBusy(false);
    setSignOutModal(false);
    if (error) showToast('خروج از حساب انجام نشد؛ دوباره تلاش کن.');
    else {
      track('signed_out');

    }
  }

  useEffect(() => {
    activeStoryIdRef.current = storyId;
  }, [storyId]);

  useEffect(() => {
    expenseModalRef.current = expenseModal;
  }, [expenseModal]);

  useSheetMetrics('expense', expenseModal && !editingExpense, sheetCommitted, {members: members.length});
  useSheetMetrics('edit', expenseModal && !!editingExpense, sheetCommitted);
  useSheetMetrics('story', storyModal, sheetCommitted, {stories:stories.length});
  useSheetMetrics('member', memberModal, sheetCommitted);
  useSheetMetrics('join', joinModal, sheetCommitted);

  /**
   * A reason shown for a moment is somebody typing; a reason still on screen
   * four seconds later is somebody stuck. Only the second is worth reporting.
   */
  useEffect(() => {
    if (!expenseModal || isExpenseValid || !expenseBlockReason) return;
    const timer = setTimeout(() => track('flow_blocked', { where: 'expense', reason: !numericAmount ? 'amount_missing' : !payerId ? 'payer_missing' : splitMode === 'equal' ? 'participants_missing' : 'share_total_mismatch' }), 4000);
    return () => clearTimeout(timer);
  }, [expenseModal, isExpenseValid, expenseBlockReason]);

  /**
   * The screen where 31 of 57 outings stopped. This says what it was actually
   * able to offer: how many payments were outstanding, and for how many of
   * them the app could not name a destination — which is every guest, because
   * guests cannot hold a card number at all. If `missing_cards` tracks
   * abandonment, the card is the problem; if people leave with every card in
   * place, recording a payment simply is not worth doing and the fix is
   * elsewhere.
   */
  useEffect(() => {
    // Reset on the way out so the next visit is reported again, but never
    // report the same picture twice within one visit.
    if (!complete || tab !== 'settlement' || storiesHome || !storyId) { lastSettlementReport.current = ''; return; }
    if (!memberCardsLoaded || cardsStory !== storyId) return;
    const payload = {
      transfers: transfers.length,
      cards_failed: memberCardsFailed,
      missing_cards: transfers.filter((transfer) => !memberCards[transfer.toId]).length,
      guest_targets: transfers.filter((transfer) => memberById(transfer.toId)?.kind === 'guest').length,
      my_card: Boolean(savedCardNumber.trim()),
    };
    const key = `${storyId}|${JSON.stringify(payload)}`;
    if (lastSettlementReport.current === key) return;
    lastSettlementReport.current = key;
    track('settlement_viewed', payload);
  }, [tab, storiesHome, storyId, cardsStory, memberCardsLoaded, memberCardsFailed, transfers, memberCards, savedCardNumber, complete]);

  useEffect(() => {
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    void syncFromCloud();
    const unsubscribe = subscribeToStoryChanges(() => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => { void syncFromCloud(); }, 250);
    });
    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      unsubscribe();
    };
  }, []);

  useEffect(() => { void loadAccount(); }, []);
  useEffect(()=>{
    let active=true;
    function open(url:string|null) {
      const code=inviteCodeFromUrl(url??'');
      if(!code || !active)return;
      openJoinModal();
      setJoinCode(code);
    }
    void Linking.getInitialURL().then(open).catch(()=>{});
    const sub=Linking.addEventListener('url',event=>open(event.url));
    return ()=>{active=false;sub.remove()};
  },[]);

  // Which screens get used, and whether people are browsing the story list or
  // sitting inside a story.
  useEffect(() => {
    track('tab_opened', { tab, view: storiesHome ? 'stories' : 'story' });
  }, [tab, storiesHome]);

  async function refreshMemberCards(targetStoryId = storyId) {
    if (tab !== 'settlement' || storiesHome || !targetStoryId) return;
    const seq = ++cardRequest.current;
    setCardsStory(targetStoryId);
    setMemberCards({});
    setMemberCardsFailed(false);
    if (isLocalWebPreview) {
      setMemberCards({});
      setMemberCardsLoaded(true);
      return;
    }
    if (!targetStoryId) return;
    setMemberCardsLoaded(false);
    try {
      const cards = await loadStoryMemberCards(targetStoryId);
      if (seq !== cardRequest.current) return;
      setMemberCards(cards);
      setMemberCardsFailed(false);
    } catch {
      if (seq !== cardRequest.current) return;
      // Card numbers are a convenience; settling still works without them.
      setMemberCards({});
      setMemberCardsFailed(true);
    } finally {
      if (seq === cardRequest.current) setMemberCardsLoaded(true);
    }
  }

  // Only fetched when the settlement screen is actually in view, so other
  // members' card numbers are not pulled down during ordinary browsing.
  useEffect(() => {
    if (tab !== 'settlement' || storiesHome) return;
    setAccountError('');
    void refreshMemberCards();
    return () => {
      cardRequest.current++;
      setMemberCardsLoaded(false);
      setMemberCards({});
      setCardsStory('');
    };
  }, [tab, storiesHome, storyId, payments.length]);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    if (!adPanelOpen) return;
    const read = () => setAdInfo(getAdDiagnostics());
    read();
    const timer = setInterval(read, 2000);
    return () => clearInterval(timer);
  }, [adPanelOpen]);

  useEffect(() => {
    if (!phoneOtpExpiresAt) return;
    const tick = () => setPhoneSecondsLeft(Math.max(0, Math.ceil((phoneOtpExpiresAt - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [phoneOtpExpiresAt]);

  const modalOpen = storyModal || joinModal || storySwitcher || finishModal || notificationsModal
    || expenseDetailsModal || expenseModal || memberModal || editMemberModal || deleteStoryModal
    || signOutModal || !!deleteMemberTarget || !!pendingTransfer || !!deleteExpenseTarget
    || familyInfoModal;
  const settling = keyboardVisible || cloudBusy;
  const adBlocked = modalOpen || settling;
  const screen = storyId + tab + String(storiesHome);
  const slot = slotFor(storiesHome ? 'groups' : tab,
    storiesHome ? stories.some(s => s.expenses.length > 0) : (tab === 'expenses' ? filteredExpenses : expenses).length > 0,
    !!storyName && complete && (Platform.OS === 'android' || isLocalWebPreview));
  const adView = useAdViewport(screen, slot, adBlocked || !!videoOpportunity, insets.bottom + 104);
  const canOfferVideo = Platform.OS === 'android' && !storiesHome && complete && !!currentMember?.userId
    && expenses.some(e => e.createdById === currentMember?.userId);
  useEffect(() => {
    if (canOfferVideo && expenseModal && !editingExpense && adView.foreground) void preloadExpenseInterstitial();
  }, [canOfferVideo, expenseModal, editingExpense, adView.foreground]);
  useEffect(() => {
    if (!videoOpportunity) return;
    const interrupted = videoOpportunity.story !== storyId || !canOfferVideo || tab !== 'home'
      || modalOpen || !adView.foreground;
    const elapsed = () => Date.now() - videoOpportunity.at;
    const delay = videoDelay(elapsed(), interrupted, settling);
    if (delay === null) {
      setVideoOpportunity(null);
      return;
    }
    let valid = true;
    const timer = setTimeout(() => {
      if (settling || Keyboard.isVisible()) { setVideoOpportunity(null); return; }
      void showExpenseInterstitial(() => valid && elapsed() < VIDEO_EXPIRES && !Keyboard.isVisible())
        .finally(() => { if (valid) setVideoOpportunity(null); });
    }, delay);
    return () => { valid = false; clearTimeout(timer); };
  }, [videoOpportunity, storyId, canOfferVideo, tab, modalOpen, settling, adView.foreground]);

  /**
   * Ordered topmost-first, because these modals stack. The explainer and the
   * confirmation dialogs are opened *on top of* the sheet or dialog that
   * launched them, so checking the launcher first closed the wrong one: back
   * from "وقتی خانواده را ثبت می‌کنی چه می‌شود؟" used to dismiss the join
   * dialog underneath and leave the explainer stranded over an empty screen.
   */
  function goBackInApp() {
    if (familyInfoModal) { setFamilyInfoModal(false); return true; }
    if (deleteMemberTarget) { setDeleteMemberTarget(null); return true; }
    if (deleteExpenseTarget) { setDeleteExpenseTarget(null); return true; }
    if (deleteStoryModal) { setDeleteStoryModal(false); return true; }
    if (pendingTransfer) { setPendingTransfer(null); return true; }
    if (signOutModal) { setSignOutModal(false); return true; }
    if (finishModal) { setFinishModal(false); return true; }
    if (editMemberModal) { setEditMemberModal(false); return true; }
    if (memberModal) { setMemberModal(false); return true; }
    if (expenseModal) { setExpenseModal(false); setEditingExpense(null); return true; }
    if (expenseDetailsModal) { setExpenseDetailsModal(false); return true; }
    if (notificationsModal) { setNotificationsModal(false); return true; }
    if (joinModal) { setJoinModal(false); return true; }
    if (storyModal && storyStep === 2) { setStoryStep(1); return true; }
    if (storyModal) { setStoryModal(false); return true; }
    if (storySwitcher) { setStorySwitcher(false); return true; }
    if (tab !== 'home') { setTab('home'); return true; }
    if (!storiesHome) { setStoriesHome(true); return true; }
    return false;
  }

  const canGoBackInApp = storyModal || joinModal || storySwitcher || finishModal || notificationsModal
    || expenseDetailsModal || expenseModal || memberModal || editMemberModal || deleteStoryModal || signOutModal || Boolean(deleteMemberTarget)
    || Boolean(pendingTransfer) || Boolean(deleteExpenseTarget) || familyInfoModal || tab !== 'home' || !storiesHome;

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (goBackInApp()) return true;

      const now = Date.now();
      if (now - lastBackPressAt.current < 2000) return false;
      lastBackPressAt.current = now;
      showToast('برای خروج، یک‌بار دیگر دکمه بازگشت گوشی را بزن.');
      return true;
    });
    return () => subscription.remove();
  }, [storyModal, storyStep, joinModal, storySwitcher, finishModal, notificationsModal, expenseDetailsModal, expenseModal, memberModal, editMemberModal, deleteStoryModal, signOutModal, deleteMemberTarget, pendingTransfer, deleteExpenseTarget, familyInfoModal, tab, storiesHome]);

  useEffect(() => {
    if (!storyId) return;
    setStories((current) => current.map((story) => story.id === storyId
      ? { ...story, name: storyName, template: storyTemplate, members, expenses, payments }
      : story));
  }, [storyId, storyName, storyTemplate, members, expenses, payments]);

  if (!fontsLoaded) {
    return <View style={styles.loading}><StatusBar style="auto" /></View>;
  }

  /** The auth user behind the member card marked "me" in this story. */
  const currentUserId = currentMember?.userId;

  function expenseAuthorName(expense: Expense) {
    if (!expense.createdById) return '';
    const author = members.find((member) => member.userId === expense.createdById);
    if (!author) return 'یکی از اعضا';
    return author.isMe ? 'تو' : author.name;
  }

  function canEditExpense(expense: Expense) {
    return Boolean(expense.createdById && currentUserId && expense.createdById === currentUserId) && !storyCompleted;
  }

  /**
   * Rebuilds the sheet state from a stored expense. Allocations are saved per
   * account with the participating person names in the label, so the people are
   * recoverable; a member's total is then spread over its own people.
   */
  function openExpenseEditor(expense: Expense, duplicate=false) {
    if (storyCompleted || (!duplicate && !canEditExpense(expense))) return;
    expenseRequest.current = randomUUID();
    const restored = expense.people ? restorePeople(expense.people,expensePeople) : null;
    if (expense.people && !restored) {
      showError('اعضای این خرج تغییر کرده‌اند. برای حفظ سهم‌ها، ویرایش متوقف شد.');
      return;
    }
    const chosenIds: string[] = [];
    const nextShares: Record<string, string> = {};
    const nextItems: Record<string, string> = {};

    for (const allocation of expense.allocations ?? []) {
      const people = expensePeople.filter((person) => person.memberId === allocation.memberId);
      if (!people.length) continue;
      const participants = matchAllocationParticipants(allocation.label, people);
      const perPerson = allocateByWeight(allocation.amount, participants.map(({ person }) => ({ memberId: person.id, weight: 1 })));
      for (const { person, item } of participants) {
        chosenIds.push(person.id);
        nextShares[person.id] = String(perPerson.find((entry) => entry.memberId === person.id)?.amount ?? 0);
        if (item) nextItems[person.id] = item;
      }
    }

    const amounts = chosenIds.map((id) => Number(nextShares[id] ?? 0));
    // An equal split only ever differs by the rounding remainder.
    const looksEqual = amounts.length > 0 && Math.max(...amounts) - Math.min(...amounts) <= 1;

    setEditingExpense(duplicate?null:expense);
    setDetailsOpen(true);
    setTitle(expense.title);
    setAmount(String(Math.round(expense.amount)));
    setCategory(expense.category ?? 'food');
    setPayerId(expense.payerId);
    setSelectedPersonIds(restored?.chosen ?? chosenIds);
    setShareInputs(restored?.shares ?? nextShares);
    setItemLabels(restored?.items ?? nextItems);
    setSplitMode(expense.splitMode ?? (Object.keys(nextItems).length ? 'itemized' : looksEqual ? 'equal' : 'custom'));
    setSplitOptionsOpen(false);
    setExpenseDetailsModal(false);
    setExpenseModal(true);
  }

  async function deleteExpense(expense: Expense) {
    if (!storyId || cloudBusy) return;
    if (isLocalWebPreview) {
      setExpenses((current) => current.filter((item) => item.id !== expense.id));
      setDeleteExpenseTarget(null);
      setExpenseDetailsModal(false);
      showToast('خرج آزمایشی حذف شد.');
      return;
    }
    setCloudBusy(true);
    try {
      await deleteOnlineExpense(expense.id);
      track('expense_deleted', { category: expense.category ?? 'unknown' });
      await syncFromCloud(storyId);
      setDeleteExpenseTarget(null);
      setExpenseDetailsModal(false);
      showToast('خرج حذف شد و دونگ‌ها دوباره محاسبه شدند');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      showError(reportedError(error, 'حذف خرج ناموفق بود', 'expense_delete'));
    } finally {
      setCloudBusy(false);
    }
  }

  function openExpenseModal() {
    // Both of these used to be a `disabled` prop, which meant the button was
    // simply inert: no explanation, and nothing to press twice before giving up.
    if (storiesHome || !storyId) {
      showToast('اول یکی از ماجراها را باز کن تا بتوانی خرج ثبت کنی.');
      return;
    }
    if (storyCompleted) {
      showToast('این ماجرا تمام شده؛ فقط می‌توانی مرورش کنی.');
      return;
    }
    setEditingExpense(null);
    expenseRequest.current = randomUUID();
    if (!expenses.length) track('first_expense_started');
    setDetailsOpen(false);
    setTitle('غذا');
    setAmount('');
    setCategory('food');
    setPayerId(currentMember?.id ?? members[0]?.id ?? '');
    setSelectedPersonIds(members.flatMap((member) => Array.from(
      { length: Math.max(1, member.shareUnits ?? 1) },
      (_, index) => member.personIds?.[index] ?? `${member.id}::${index}`,
    )));
    setSplitMode('equal');
    setSplitOptionsOpen(false);
    setShareInputs({});
    setItemLabels({});
    sheetCommitted.current.expense = false;
    setExpenseModal(true);
  }

  /** Step one asks what the outing is; step two asks who is on it. */
  function goToPeopleStep() {
    if (!newStoryName.trim() || cloudBusy) return;
    // One field already waiting, so the next move is to type rather than to
    // find a button first.
    setNewCompanions((current) => (current.length ? current : [{ name: '', subs: [] }]));
    setStoryStep(2);
  }

  function changeCompanionName(index: number, value: string) {
    setNewCompanions((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, name: value } : item)));
  }

  function removeCompanionField(index: number) {
    setNewCompanions((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  function addCompanionSub(index: number) {
    setNewCompanions((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, subs: [...item.subs, ''] } : item)));
  }

  function changeCompanionSub(index: number, subIndex: number, value: string) {
    setNewCompanions((current) => current.map((item, itemIndex) => (itemIndex === index
      ? { ...item, subs: item.subs.map((sub, i) => (i === subIndex ? value : sub)) }
      : item)));
  }

  function removeCompanionSub(index: number, subIndex: number) {
    setNewCompanions((current) => current.map((item, itemIndex) => (itemIndex === index
      ? { ...item, subs: item.subs.filter((_, i) => i !== subIndex) }
      : item)));
  }

  function resetStoryDraft() {
    storyDraftId.current = "";
    setNewStoryName('');
    setNewCompanions([]);
    setOwnerSubNames([]);
    setSplitByFamily(false);
    setStoryStep(1);
  }

  async function createStory() {
    const name = newStoryName.trim();
    if (!name || cloudBusy) return;
    // In per-person mode every row is one person. In per-family mode a row is
    // whoever pays, and the names under it are the people they pay for.
    const cleanFamilyNames = splitByFamily ? ownerSubNames.map((item) => item.trim()).filter(Boolean) : [];
    const ownerUnits = 1 + cleanFamilyNames.length;
    // A blank row is a field the user opened and left alone, not an error.
    const companions = newCompanions
      .map((item) => ({
        name: item.name.trim(),
        subs: (splitByFamily ? item.subs : []).map((sub) => sub.trim()).filter(Boolean),
      }))
      .filter((item) => item.name);
    if (companions.some((item) => item.name.length < 2)) {
      showToast('نام هر نفر باید دست‌کم دو حرف باشد.');
      return;
    }
    if (cleanFamilyNames.some((item) => item.length < 2) || companions.some((item) => item.subs.some((sub) => sub.length < 2))) {
      showToast('نام هر عضو خانواده باید دست‌کم دو حرف باشد.');
      return;
    }

    if (isLocalWebPreview) {
      const previewId = `local-story-${Date.now()}`;
      const ownerDisplayName = accountName.trim() || 'من';
      const previewStory: Story = {
        id: previewId,
        name,
        template: newStoryTemplate,
        members: [
          { id: `${previewId}-owner`, name: ownerDisplayName, color: AVATAR_COLORS[0], isMe: true, shareUnits: ownerUnits, kind: 'registered', userId: 'local-preview-user', householdMembers: [ownerDisplayName, ...cleanFamilyNames] },
          ...companions.map((companion, index) => ({
            id: `${previewId}-guest-${index}`,
            name: companion.name,
            color: AVATAR_COLORS[(index + 1) % AVATAR_COLORS.length],
            shareUnits: 1 + companion.subs.length,
            kind: 'guest' as const,
            householdMembers: [companion.name, ...companion.subs],
          })),
        ],
        expenses: [],
        payments: [],
        status: 'active',
        ownerId: 'local-preview-user',
        inviteCode: 'TESTLOCAL',
      };
      setStories((current) => [previewStory, ...current]);
      hydrateActiveStory(previewStory);
      setStoriesHome(false);
      setTab('home');
      setStoryModal(false);
      setStorySwitcher(false);
      resetStoryDraft();
      showToast('ماجرای آزمایشی ساخته شد؛ پیامکی ارسال نمی‌شود.');
      return;
    }

    if (pendingWrite.current) return;
    pendingWrite.current = true;
    setCloudBusy(true);
    try {
      if (!storyDraftId.current) storyDraftId.current = randomUUID();
      const nextStoryId = await createOnlineStory(
        storyDraftId.current, name, newStoryTemplate, [accountName.trim() || 'من', ...cleanFamilyNames],
        companions.map(person => [person.name, ...person.subs]),
      );
      await syncFromCloud(nextStoryId, true);
      setStoryModal(false);
      setStorySwitcher(false);
      resetStoryDraft();
      sheetCommitted.current.story = true;
      if (stories.filter(st=>st.ownerId===currentUserId).length===1) track('second_story_created');
      track('story_created', {
        template: newStoryTemplate,
        members: companions.length + 1,
        split: splitByFamily ? 'family' : 'person',
        partial: false,
      });
      showToast('ماجرای آنلاین جدیدت آماده‌ست');
    } catch (error) {
      showError(reportedError(error, 'ساخت ماجرا ناموفق بود', 'story_create'));
    } finally {
      pendingWrite.current = false;
      setCloudBusy(false);
    }
  }

  function openNewStory() {
    resetStoryDraft();
    setNewStoryName('شام دوستانه');
    setNewStoryTemplate('restaurant');
    setStorySwitcher(false);
    sheetCommitted.current.story = false;
    setStoryModal(true);
  }

  function switchStory(story: Story) {
    pendingOpen.current = '';
    hydrateActiveStory(story);
    // A filter left over from the previous story silently hides expenses here.
    setExpenseFilter('all');
    setTab('home');
    setStoriesHome(false);
    setStorySwitcher(false);
    showToast(`وارد «${story.name}» شدی`);
  }

  async function finishStory() {
    if (!storyId || storyCompleted || cloudBusy) return;
    if (isLocalWebPreview) {
      setStories((current) => current.map((story) => (story.id === storyId ? { ...story, status: 'completed' as const } : story)));
      setFinishModal(false);
      setStoriesHome(true);
      setTab('home');
      showToast(`ماجرای «${storyName}» با موفقیت تمام شد`);
      return;
    }
    setCloudBusy(true);
    try {
      await completeOnlineStory(storyId);
      track('story_finished', { members: members.length, expenses: expenses.length });
      await syncFromCloud(storyId);
      setFinishModal(false);
      setStoriesHome(true);
      setTab('home');
      showToast(`ماجرای «${storyName}» با موفقیت تمام شد`);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      showError(reportedError(error, 'اتمام ماجرا ناموفق بود', 'story_finish'));
    } finally {
      setCloudBusy(false);
    }
  }

  function chooseCategory(nextCategory: ExpenseCategory) {
    setCategory(nextCategory);
    if (!title.trim() || CATEGORIES.some((item) => item.label === title.trim())) {
      setTitle(CATEGORIES.find((item) => item.id === nextCategory)?.label ?? 'هزینه');
    }
    void Haptics.selectionAsync();
  }

  /**
   * "مبلغ هر نفر جدا" and "سفارش هر نفر" both start from nothing, so the first
   * thing the reader meets is a column of empty boxes and a total that refuses
   * to match. Starting from an even split and correcting two rows is the same
   * answer with far less typing.
   */
  function fillSharesEqually() {
    if (numericAmount <= 0 || !expensePeople.length) return;
    const shares = allocateByWeight(numericAmount, expensePeople.map((person) => ({ memberId: person.id, weight: 1 })));
    setShareInputs(Object.fromEntries(shares.map((share) => [share.memberId, String(share.amount)])));
    void Haptics.selectionAsync();
  }

  function toggleExpensePerson(id: string) {
    setSelectedPersonIds((current) => (
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    ));
    void Haptics.selectionAsync();
  }

  function showToast(message: string, tone: 'ok' | 'error' = 'ok') {
    // Without clearing the previous timer, a second toast inherits the first
    // one's countdown and can vanish almost immediately.
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    setToastTone(tone);
    toastTimer.current = setTimeout(() => {
      toastTimer.current = null;
      setToast('');
    }, tone === 'error' ? 5200 : 2800);
  }

  /** Something went wrong and the reader has to read it, not glimpse it. */
  function showError(message: string) {
    showToast(message, 'error');
  }

  /**
   * The toast is the only place several failures are ever reported, so it has
   * to exist on every screen that can produce one — including the first-run
   * screen, where a mistyped invite code or a failed story creation used to
   * leave nothing behind but a button that stopped spinning.
   */
  function renderToast() {
    if (!toast) return null;
    const isError = toastTone === 'error';
    return (
      <View style={styles.toast} accessibilityLiveRegion="polite">
        <View style={[styles.toastCheck, isError && styles.toastCheckError]}>
          {isError ? <AlertTriangle size={15} color="#FFFFFF" /> : <Check size={15} color="#FFFFFF" />}
        </View>
        <AppText style={styles.toastText}>{toast}</AppText>
      </View>
    );
  }

  function openNotification(item: AccountNotification) {
    switchStory(item.story);
    setTab('settlement');
    setStoriesHome(false);
    setNotificationsModal(false);
  }

  async function markTransferPaid(transfer: Transfer) {
    if (!storyId || cloudBusy || pendingWrite.current) return;
    if (!complete || (transfer.reverses ? payments.some(p=>p.reverses===transfer.reverses) : !transfers.some(t=>t.amount===transfer.amount && t.fromId===transfer.fromId && t.toId===transfer.toId))) {
      setPendingTransfer(null); showError('مانده‌ها عوض شده‌اند. دوباره بررسی کن.'); return;
    }
    if (isLocalWebPreview) {
      const payment: SettlementPayment = { enteredBy:currentUserId, reverses:transfer.reverses,id: `local-payment-${Date.now()}`, createdAt: new Date().toISOString(), fromId: transfer.fromId, toId: transfer.toId, amount: transfer.amount };
      setPayments((current) => [...current, payment]);
      setStories((current) => current.map((story) => (story.id === storyId
        ? { ...story, payments: [...(story.payments ?? []), payment] }
        : story)));
      setPendingTransfer(null);
      showToast('پرداخت آزمایشی ثبت شد.');
      return;
    }
    setCloudBusy(true);
    try {
      pendingWrite.current=true;
      await recordOnlinePayment(storyId, transfer,paymentKey.current);
      // The settlement screen is the end of the funnel; this is the step that
      // says whether people actually finish paying each other back.
      track(transfer.reverses?'payment_corrected':'transfer_marked_paid');
      const updated=await syncFromCloud(storyId);
      if(!transfer.reverses && updated && ledgerComplete(updated.members,updated.expenses,updated.payments) &&
        applySettlementPayments(calculateBalances(updated.members,updated.expenses),updated.payments).every(b=>!b.amount)) track('settlement_completed');
      setPendingTransfer(null);
      showToast(transfer.reverses?'اصلاح در تاریخچه ثبت شد.':'پرداخت ثبت شد. پولی از داخل اپ جابه‌جا نشد.');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      showError(reportedError(error, 'ثبت پرداخت ناموفق بود', 'payment'));
    } finally {
      pendingWrite.current=false;
      setCloudBusy(false);
    }
  }

  function openExpenseDetails(expense: Expense) {
    setSelectedExpense(expense);
    setExpenseDetailsModal(true);
  }

  async function addExpense() {
    if (!isExpenseValid || !storyId || cloudBusy) return;
    if (pendingWrite.current || storyCompleted) return;
    const people = expensePeople.map(p => ({
      id:p.id, memberId:p.memberId,
      amount:splitMode==='equal' ? (equalAmounts.get(p.id) ?? 0) : Number(shareInputs[p.id] || 0),
      item:splitMode==='itemized' ? itemLabels[p.id]?.trim() : undefined,
    })).filter(p => splitMode==='equal' ? selectedPersonIds.includes(p.id) : p.amount>0);
    const allocations = members.flatMap(member => {
      const shares=people.filter(p=>p.memberId===member.id);
      if (!shares.length) return [];
      return [{ memberId:member.id, amount:shares.reduce((a,p)=>a+p.amount,0),
        label:shares.map(p=> (expensePeople.find(x=>x.id===p.id)?.name ?? member.name)+(p.item?'‌: '+p.item:'')).join('، ') }];
    });
    const nextExpense: Expense = {
      id: '',
      title: title.trim() || categoryInfo(category).label,
      amount: Math.round(numericAmount),
      payerId,
      allocations, people, splitMode,
      createdAt: 'همین حالا',
      category,
      participantPersonCount: splitMode === 'equal'
        ? selectedPersonIds.length
        : expensePeople.filter((person) => Number(shareInputs[person.id] || 0) > 0).length,
    };

    if (isLocalWebPreview) {
      // Mirrors the server trigger so the ownership controls are exercisable here.
      const localExpense = { ...nextExpense, id: editingExpense?.id ?? `local-expense-${Date.now()}`, createdById: currentUserId };
      setExpenses((current) => (editingExpense
        ? current.map((item) => (item.id === editingExpense.id ? localExpense : item))
        : [localExpense, ...current]));
      setEditingExpense(null);
      setExpenseModal(false);
      setTab('home');
      showToast(editingExpense ? 'خرج آزمایشی ویرایش شد.' : 'خرج آزمایشی با افراد انتخاب‌شده ثبت شد.');
      return;
    }
    setCloudBusy(true);
    try {
      pendingWrite.current = true;
      await saveOnlineExpense(storyId,nextExpense,expenseRequest.current,editingExpense);
      if (editingExpense) {
        // No titles and no amounts: how people split is the useful part, and
        // what they spent is nobody else's business.
        sheetCommitted.current.edit = true;
        track('expense_edited', { category, split: splitMode, people: nextExpense.participantPersonCount ?? 0 });
        await syncFromCloud(storyId);
        setEditingExpense(null);
        setExpenseModal(false);
        setTab('home');
        showToast('خرج ویرایش شد و دونگ‌ها دوباره محاسبه شدند');
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return;
      }
      if (!expenses.length) track('first_expense_added');
      sheetCommitted.current.expense = true;
      track('expense_added', { category, split: splitMode, people: nextExpense.participantPersonCount ?? 0 });
      const refreshed = await syncFromCloud(storyId);
      Keyboard.dismiss();
      setExpenseModal(false);
      setTab('home');
      showToast('خرج ثبت شد');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (canOfferVideo && refreshed?.id === storyId && AppState.currentState === 'active') {
        setVideoOpportunity({story:storyId, at:Date.now()});
      }
    } catch (error) {
      showError(reportedError(error, 'ثبت خرج ناموفق بود', 'expense_save'));
    } finally {
      pendingWrite.current=false;
      setCloudBusy(false);
    }
  }

  async function addMember() {
    const name = newMemberName.trim();
    if (name.length < 2 || !storyId || cloudBusy) return;
    const shareUnits = Math.min(12, Math.max(1, Number(newMemberUnits || 1)));
    const additionalNames = newHouseholdNameInputs.map((item) => item.trim());
    if (additionalNames.length !== Math.max(0, shareUnits - 1) || additionalNames.some((item) => item.length < 2)) {
      showToast('نام همه اعضای خانواده را وارد کن.');
      return;
    }
    const householdMembers = [name, ...additionalNames];
    if (isLocalWebPreview) {
      const localMember: Member = {
        id: `local-member-${Date.now()}`,
        name,
        color: AVATAR_COLORS[members.length % AVATAR_COLORS.length],
        shareUnits,
        kind: 'guest',
        householdMembers,
      };
      setMembers((current) => [...current, localMember]);
      setNewMemberName('');
      setNewMemberUnits('1');
      setNewHouseholdNameInputs([]);
      setMemberModal(false);
      showToast(`${name} با اعضای خانواده اضافه شد`);
      return;
    }
    setCloudBusy(true);
    try {
      await addOnlineGuest(storyId, name, shareUnits, householdMembers);
      sheetCommitted.current.member = true;
      track('member_added', { mode: memberMode, household: shareUnits });
      await syncFromCloud(storyId);
      setNewMemberName('');
      setNewMemberUnits('1');
      setNewHouseholdNameInputs([]);
      setMemberModal(false);
      showToast(`${name} به‌عنوان عضو بدون اپ اضافه شد`);
    } catch (error) {
      showError(reportedError(error, 'افزودن عضو ناموفق بود', 'member_add'));
    } finally {
      setCloudBusy(false);
    }
  }

  function changeNewMemberUnits(value: string) {
    const normalized = normalizeDigits(value).replace(/^0+/, '');
    const shareUnits = normalized ? Math.min(12, Math.max(1, Number(normalized))) : 0;
    setNewMemberUnits(shareUnits ? String(shareUnits) : '');
    setNewHouseholdNameInputs((current) => Array.from(
      { length: Math.max(0, shareUnits - 1) },
      (_, index) => current[index] ?? '',
    ));
  }

  function openNewMemberModal() {
    setNewMemberName('');
    setNewMemberUnits('1');
    setNewHouseholdNameInputs([]);
    setNewMemberFamilyOpen(false);
    setMemberMode(canManageGuests ? 'guest' : 'invite');
    sheetCommitted.current.member = false;
    setMemberModal(true);
  }

  function openMemberEditor(member: Member) {
    if ((!canManageGuests && !member.isMe) || storyCompleted) return;
    const shareUnits = Math.max(1, member.shareUnits ?? 1);
    const fixedHeadName = member.householdMembers?.[0] || (member.isMe ? accountName.trim() || member.name : member.name);
    const savedAdditionalNames = member.householdMembers?.[0] === fixedHeadName
      ? member.householdMembers.slice(1)
      : (member.householdMembers ?? []);
    setEditingMember(member);
    setEditMemberName(member.name);
    setEditMemberUnits(String(shareUnits));
    setEditHouseholdNameInputs(Array.from({ length: Math.max(0, shareUnits - 1) }, (_, index) => savedAdditionalNames[index] ?? ''));
    setEditMemberModal(true);
  }

  function changeEditMemberUnits(value: string) {
    const normalized = normalizeDigits(value).replace(/^0+/, '');
    const shareUnits = normalized ? Math.min(12, Math.max(1, Number(normalized))) : 0;
    setEditMemberUnits(shareUnits ? String(shareUnits) : '');
    setEditHouseholdNameInputs((current) => Array.from(
      { length: Math.max(0, shareUnits - 1) },
      (_, index) => current[index] ?? '',
    ));
  }

  async function saveMemberEdit() {
    if (!editingMember || !storyId || cloudBusy) return;
    const name = editMemberName.trim();
    if (editingMember.kind === 'guest' && name.length < 2) return;
    const shareUnits = Math.min(12, Math.max(1, Number(editMemberUnits || 1)));
    const editableNames = editHouseholdNameInputs.map((item) => item.trim());
    if (editableNames.length !== Math.max(0, shareUnits - 1) || editableNames.some((item) => item.length < 2)) {
      showToast('نام همه اعضای خانواده را وارد کن.');
      return;
    }
    const fixedHeadName = editingMember.householdMembers?.[0] || accountName.trim() || editingMember.name;
    const householdMembers = [editingMember.kind === 'guest' ? name : fixedHeadName, ...editableNames];
    if (isLocalWebPreview) {
      setMembers((current) => current.map((member) => member.id === editingMember.id
        ? { ...member, name: name || member.name, shareUnits, householdMembers }
        : member));
      setEditMemberModal(false);
      setEditingMember(null);
      showToast('اطلاعات حساب و افراد آن ویرایش شد');
      return;
    }
    setCloudBusy(true);
    try {
      await updateOnlineMember(editingMember.id, name, shareUnits, householdMembers);
      track('member_edited', { kind: editingMember.kind ?? 'guest', household: shareUnits });
      await syncFromCloud(storyId);
      setEditMemberModal(false);
      setEditingMember(null);
      showToast('اطلاعات عضو ویرایش شد');
    } catch (error) {
      showError(reportedError(error, 'ویرایش عضو ناموفق بود', 'member_edit'));
    } finally {
      setCloudBusy(false);
    }
  }

  async function removeGuestMember(member: Member) {
    if (!storyId || cloudBusy) return;
    if (isLocalWebPreview) {
      setMembers((current) => current.filter((item) => item.id !== member.id));
      setDeleteMemberTarget(null);
      setEditMemberModal(false);
      showToast(`${member.name} حذف شد`);
      return;
    }
    setCloudBusy(true);
    try {
      await deleteOnlineGuest(member.id);
      track('member_removed');
      await syncFromCloud(storyId);
      setDeleteMemberTarget(null);
      setEditMemberModal(false);
      showToast(`${member.name} از این ماجرا حذف شد`);
    } catch (error) {
      setDeleteMemberTarget(null);
      showError(reportedError(error, 'حذف این نفر ناموفق بود', 'member_delete'));
    } finally {
      setCloudBusy(false);
    }
  }

  async function deleteStory() {
    if (!storyId || !canManageGuests || cloudBusy) return;
    const deletedName = storyName;
    if (isLocalWebPreview) {
      setStories((current) => current.filter((story) => story.id !== storyId));
      setDeleteStoryModal(false);
      setStoriesHome(true);
      setTab('home');
      setStoryId('');
      setStoryName('');
      setMembers([]);
      setExpenses([]);
      setPayments([]);
      showToast(`ماجرای «${deletedName}» حذف شد`);
      return;
    }
    setCloudBusy(true);
    try {
      await deleteOnlineStory(storyId);
      track('story_deleted', { members: members.length, expenses: expenses.length });
      activeStoryIdRef.current = '';
      setStoryId('');
      setStoryName('');
      setMembers([]);
      setExpenses([]);
      setPayments([]);
      setDeleteStoryModal(false);
      await syncFromCloud();
      setStoriesHome(true);
      setTab('home');
      showToast(`ماجرای «${deletedName}» حذف شد`);
    } catch (error) {
      showError(reportedError(error, 'حذف ماجرا ناموفق بود', 'story_delete'));
    } finally {
      setCloudBusy(false);
    }
  }

  function openJoinModal() {
    setJoinCode('');
    setJoinUnits('1');
    setJoinHouseholdNameInputs([]);
    setJoinFamilyOpen(false);
    sheetCommitted.current.join = false;
    setJoinModal(true);
  }

  async function joinStory() {
    const code = joinCode.trim().toUpperCase();
    const shareUnits = Math.min(12, Math.max(1, Number(joinUnits || 1)));
    const additionalNames = joinHouseholdNameInputs.slice(0, shareUnits - 1).map((name) => name.trim());
    if (!code || cloudBusy || additionalNames.some((name) => name.length < 2)) return;
    setCloudBusy(true);
    try {
      const joinedStoryId = await joinOnlineStory(code, shareUnits, [accountName.trim() || 'من', ...additionalNames]);
      sheetCommitted.current.join = true;
      track('story_joined', { household: shareUnits });
      await syncFromCloud(joinedStoryId, true);
      setJoinCode('');
      setJoinUnits('1');
      setJoinHouseholdNameInputs([]);
      setJoinFamilyOpen(false);
      setJoinModal(false);
      showToast('با موفقیت به ماجرا پیوستی');
    } catch (error) {
      showError(reportedError(error, 'کد دعوت معتبر نیست', 'join'));
    } finally {
      setCloudBusy(false);
    }
  }

  async function copyCardNumber(card: string, ownerName: string) {
    await Clipboard.setStringAsync(card);
    track('card_copied');
    showToast(`شماره کارت ${ownerName} کپی شد`);
    void Haptics.selectionAsync();
  }

  async function copyInviteCode() {
    if (!activeStory?.inviteCode) return;
    await Clipboard.setStringAsync(activeStory.inviteCode);
    sheetCommitted.current.member = true;
    track('invite_copied');
    showToast('کد دعوت کپی شد');
  }

  async function shareInviteCode() {
    if (!activeStory?.inviteCode) return;
    sheetCommitted.current.member = true;
    const code=activeStory.inviteCode;
    const message=`دعوت به گروه دنگودونگ\nکد ورود: ${code}\ndongodong://join/${encodeURIComponent(code)}\nدریافت برنامه: ${installUrl}`;
    try {
      if(Platform.OS==='web'){await Clipboard.setStringAsync(message);showToast('دعوت کپی شد');return;}
      const result=await Share.share({message});
      if(result.action!==Share.dismissedAction)track('invite_shared');
    } catch {showError('ارسال انجام نشد. کد دعوت رو کپی کن.');}
  }

  function renderExpense(expense: Expense) {
    const payer = memberById(expense.payerId);
    const participantCount = expense.participantPersonCount ?? expense.allocations?.length ?? expense.participantIds?.length ?? 0;
    return (
      <Pressable
        key={expense.id}
        accessibilityRole="button"
        accessibilityLabel={`${expense.title}، ${formatMoney(expense.amount)}، پرداخت‌کننده ${payer?.name}`}
        onPress={() => openExpenseDetails(expense)}
        style={({ pressed }) => [styles.expenseCard, pressed && styles.pressed]}
      >
        <CategoryBadge category={expense.category} />
        <View style={styles.expenseCopy}>
          <AppText style={styles.expenseTitle}>{expense.title}</AppText>
          <View style={styles.expensePayerRow}>
            <Avatar member={payer} size={20} />
            <AppText style={styles.expenseMeta}>{payer?.name} پرداخت کرد · {expense.createdAt}</AppText>
          </View>
        </View>
        <View style={styles.expenseValueBox}>
          <AppText style={styles.expenseAmount}>{formatMoney(expense.amount)}</AppText>
          <AppText style={styles.expenseSplit}>سهم {faNumber.format(participantCount)} نفر</AppText>
        </View>
        {canEditExpense(expense) && <Pencil size={13} color={C.faint} />}
        <ChevronLeft size={18} color={C.faint} />
      </Pressable>
    );
  }

  function renderStoryCard(story: Story) {
    const template = STORY_TEMPLATES.find((item) => item.id === story.template) ?? STORY_TEMPLATES[4];
    const storyTotal = story.expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const completed = story.status === 'completed';
    const peopleCount = story.members.reduce((sum, member) => sum + Math.max(1, member.shareUnits ?? 1), 0);
    return (
      <Pressable key={story.id} accessibilityRole="button" onPress={() => switchStory(story)} style={({ pressed }) => [styles.dashboardStoryCard, completed && styles.dashboardStoryCardCompleted, pressed && styles.pressed]}>
        <View style={[styles.dashboardStoryEmoji, completed && styles.dashboardStoryEmojiCompleted]}><AppText style={styles.dashboardStoryEmojiText}>{template.emoji}</AppText></View>
        <View style={styles.dashboardStoryCopy}>
          <View style={styles.dashboardStoryTitleRow}>{completed && <View style={styles.completedBadge}><Check size={11} color={C.mintDark} /><AppText style={styles.completedBadgeText}>تمام‌شده</AppText></View>}<AppText style={styles.dashboardStoryTitle}>{story.name}</AppText></View>
          {/* "۱ نماینده" was the data model talking. The account count only says
              anything once it differs from the head count. */}
          <AppText style={styles.dashboardStoryMeta}>{peopleCount === story.members.length
            ? `${faNumber.format(peopleCount)} نفر · ${faNumber.format(story.expenses.length)} خرج`
            : `${faNumber.format(peopleCount)} نفر در ${faNumber.format(story.members.length)} حساب · ${faNumber.format(story.expenses.length)} خرج`}</AppText>
          <AppText style={styles.dashboardStoryTotal}>{formatMoney(storyTotal)}</AppText>
        </View>
        <ChevronLeft size={20} color={completed ? C.faint : C.purpleDark} />
      </Pressable>
    );
  }

  function renderFamilyInfoModal() {
    return (
      <Modal visible={familyInfoModal} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setFamilyInfoModal(false)}>
        {familyInfoModal && (
        <View style={[styles.centeredBackdrop, { paddingBottom: 22 + bottomInset }]}>
          <View style={styles.finishDialog} accessibilityViewIsModal>
            <View style={styles.dialogIcon}><Users size={26} color={C.purpleDark} /></View>
            <AppText style={styles.dialogTitle}>وقتی خانواده را ثبت می‌کنی چه می‌شود؟</AppText>

            <View style={styles.familyInfoRow}>
              <View style={[styles.familyInfoBullet, { backgroundColor: C.mintPale }]}><Check size={12} color={C.mintDark} /></View>
              <AppText style={styles.familyInfoText}>در هر خرج، هر عضو خانواده یک سهم جداگانه حساب می‌شود؛ انگار همه سر میز بوده‌اند.</AppText>
            </View>
            <View style={styles.familyInfoRow}>
              <View style={[styles.familyInfoBullet, { backgroundColor: C.mintPale }]}><Check size={12} color={C.mintDark} /></View>
              <AppText style={styles.familyInfoText}>ولی تسویه یک‌جاست: دونگ همه‌شان روی حساب تو جمع می‌شود و تو یک‌بار پرداخت یا دریافت می‌کنی.</AppText>
            </View>
            <View style={styles.familyInfoRow}>
              <View style={[styles.familyInfoBullet, { backgroundColor: C.debtPale }]}><X size={12} color={C.debt} /></View>
              <AppText style={styles.familyInfoText}>اینجا جای دوستان نیست. هر کسی که خودش جدا تسویه می‌کند باید عضو جدا باشد.</AppText>
            </View>

            <AppText style={styles.familyInfoExample}>
              مثال: شام ۴۰۰ هزار تومان بین ۴ نفر. اگر تو و همسرت با یک حساب باشید، سهم شما ۲۰۰ هزار تومان می‌شود و همان یک مبلغ با تو تسویه می‌شود.
            </AppText>

            <Pressable accessibilityRole="button" onPress={() => setFamilyInfoModal(false)} style={[styles.expenseDetailsCloseButton, styles.familyInfoButton]}>
              <AppText style={styles.expenseDetailsCloseText}>متوجه شدم</AppText>
            </Pressable>
          </View>
        </View>
        )}
      </Modal>
    );
  }

  function renderStorySheetBody() {
    if (storyStep === 1) {
      return (
        <>
          <AppText style={styles.formLabel}>اسم گروه یا دورهمی</AppText>
          <AppText style={styles.storyNameHelper}>می‌تونی اسم پیشنهادی رو تغییر بدی.</AppText>
          <TextInput style={styles.formInput} value={newStoryName} onChangeText={setNewStoryName} accessibilityLabel="نام گروه" selectTextOnFocus returnKeyType="next" onSubmitEditing={goToPeopleStep} placeholder="مثلاً شام جمعه" placeholderTextColor={C.faint} textAlign="right" autoFocus />

          <AppText style={styles.formLabel}>برای چه کاری؟</AppText>
          <View style={styles.storyTemplateGrid}>
            {STORY_TEMPLATES.map((template) => {
              const active = newStoryTemplate === template.id;
              return <Pressable key={template.id} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => {
                if (!newStoryName.trim() || newStoryName==='شام دوستانه' || STORY_TEMPLATES.some(t=>t.label===newStoryName)) setNewStoryName(template.label);
                setNewStoryTemplate(template.id);
              }} style={[styles.storyTemplate, active && styles.storyTemplateActive]}><AppText style={styles.storyTemplateEmoji}>{template.emoji}</AppText><AppText style={[styles.storyTemplateText, active && styles.storyTemplateTextActive]}>{template.label}</AppText>{active && <View style={styles.storyTemplateCheck}><Check size={11} color="#FFFFFF" /></View>}</Pressable>;
            })}
          </View>
          <AppText style={styles.storyHelper}>بقیه لازم نیست برنامه رو نصب کنند.</AppText>

          <Pressable accessibilityRole="button" disabled={!newStoryName.trim()} onPress={goToPeopleStep} style={[styles.createStoryButton, !newStoryName.trim() && styles.saveButtonDisabled]}>
            <ArrowLeft size={20} color="#FFFFFF" />
            <AppText style={styles.saveButtonText}>بعدی: چه کسانی هستند؟</AppText>
          </Pressable>
        </>
      );
    }

    const namedCompanions = newCompanions.filter((item) => item.name.trim());
    // Checked before the button rather than after the press: a one-letter name
    // used to be a toast that appeared where the finished story should have
    // been, with no sign of which row it meant.
    const familySubNames = splitByFamily
      ? [...ownerSubNames, ...newCompanions.flatMap((item) => item.subs)]
      : [];
    const hasTooShortName = [...newCompanions.map((item) => item.name), ...familySubNames]
      .map((name) => name.trim())
      .some((name) => name.length === 1);
    const headcount = splitByFamily
      ? 1 + ownerSubNames.filter((item) => item.trim()).length
        + namedCompanions.reduce((sum, item) => sum + 1 + item.subs.filter((sub) => sub.trim()).length, 0)
      : 1 + namedCompanions.length;

    // A filled circle with the first letter is the clearest "this one is
    // written down" signal there is; an empty outline reads as a blank waiting
    // to be filled. Testers could not tell the two apart from the box colours.
    function renderInitial(name: string, color: string, size = 34) {
      const trimmed = name.trim();
      return (
        <View style={[
          styles.peopleInitial,
          { width: size, height: size, borderRadius: size * 0.36 },
          trimmed ? { backgroundColor: color } : styles.peopleInitialEmpty,
        ]}>
          {trimmed ? <AppText style={styles.peopleInitialText}>{trimmed.slice(0, 1)}</AppText> : null}
        </View>
      );
    }

    function renderSubNames(headName: string, color: string, subs: string[], onChange: (index: number, value: string) => void, onRemove: (index: number) => void, onAdd: () => void) {
      const owner = headName.trim();
      return (
        <View style={styles.subList}>
          {subs.map((value, subIndex) => (
            <View key={subIndex} style={styles.subRow}>
              {renderInitial(value, color, 28)}
              <TextInput
                value={value}
                onChangeText={(text) => onChange(subIndex, text)}
                style={styles.subNameInput}
                placeholder={owner ? `یکی از خانوادهٔ ${owner}` : 'اسم عضو خانواده'}
                placeholderTextColor={C.faint}
                textAlign="right"
              />
              <Pressable accessibilityRole="button" accessibilityLabel="حذف این عضو" onPress={() => onRemove(subIndex)} style={styles.subRemove}>
                <X size={13} color={C.debt} />
              </Pressable>
            </View>
          ))}
          <Pressable accessibilityRole="button" onPress={onAdd} style={styles.addSubButton}>
            <Plus size={14} color={C.purpleDark} />
            <AppText style={styles.addSubText}>{owner ? `افزودن عضو خانوادهٔ ${owner}` : 'افزودن عضو خانواده'}</AppText>
          </Pressable>
        </View>
      );
    }

    const myName = accountName.trim();

    return (
      <>
        {/* The question the screen is asking, above the two ways to answer it.
            Lost when the mode switch went in; the tabs alone read as settings. */}
        <AppText style={styles.peopleQuestion}>کی‌ها توی «{newStoryName.trim()}» هستند؟</AppText>

        <View style={styles.shareModeTabs}>
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected: !splitByFamily }}
            onPress={() => setSplitByFamily(false)}
            style={[styles.shareModeTab, !splitByFamily && styles.shareModeTabActive]}
          >
            <AppText style={[styles.shareModeTabTitle, !splitByFamily && styles.shareModeTabTitleActive]}>هر کس جدا</AppText>
            <AppText style={styles.shareModeTabHint}>هر نفر دونگ خودش را می‌دهد</AppText>
          </Pressable>
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected: splitByFamily }}
            onPress={() => setSplitByFamily(true)}
            style={[styles.shareModeTab, splitByFamily && styles.shareModeTabActive]}
          >
            <AppText style={[styles.shareModeTabTitle, splitByFamily && styles.shareModeTabTitleActive]}>خانوادگی</AppText>
            <AppText style={styles.shareModeTabHint}>دونگ خانواده یک‌جا داده می‌شود</AppText>
          </Pressable>
        </View>

        <AppText style={styles.peopleIntroText}>{splitByFamily
          ? 'برای هر خانواده، اسم سرپرست را بنویس — کسی که آخرش تسویه می‌کند — و زیرش بقیهٔ خانواده را. سهم هر نفر جدا حساب می‌شود، ولی یک مبلغ با سرپرست تسویه می‌شود.'
          : 'اسم همه را بنویس. بعد از ساخت ماجرا می‌توانی با کد دعوت، هر کدام را که اپ دارد هم به ماجرا بیاوری.'}</AppText>

        <View style={styles.peopleList}>
          <View style={[styles.peopleCard, styles.peopleCardSelf]}>
            <View style={styles.peopleCardHead}>
              {renderInitial(myName || 'ت', AVATAR_COLORS[0])}
              <AppText style={styles.selfRowName}>{myName || 'خودت'}</AppText>
              <View style={styles.meBadge}><AppText style={styles.meText}>تو</AppText></View>
            </View>
            {splitByFamily && renderSubNames(
              myName,
              AVATAR_COLORS[0],
              ownerSubNames,
              (index, value) => setOwnerSubNames((current) => current.map((item, i) => (i === index ? value : item))),
              (index) => setOwnerSubNames((current) => current.filter((_, i) => i !== index)),
              () => setOwnerSubNames((current) => [...current, '']),
            )}
          </View>

          {newCompanions.map((companion, index) => {
            const color = AVATAR_COLORS[(index + 1) % AVATAR_COLORS.length];
            return (
              <View key={index} style={styles.peopleCard}>
                <View style={styles.peopleCardHead}>
                  {renderInitial(companion.name, color)}
                  <TextInput
                    autoFocus={index === newCompanions.length - 1 && !companion.name}
                    value={companion.name}
                    onChangeText={(text) => changeCompanionName(index, text)}
                    style={styles.headNameInput}
                    ref={node=>{companionsRef.current[index]=node;}}
                    accessibilityLabel={`نام همراه ${index+1}`} returnKeyType="next"
                    onSubmitEditing={()=>{
                      if (!newCompanions[index].name.trim()) return;
                      if (!newCompanions[index+1]) setNewCompanions(list=>[...list,{name:'',subs:[]}]);
                      requestAnimationFrame(()=>companionsRef.current[index+1]?.focus());
                    }}
                    placeholder={splitByFamily ? 'سرپرست خانواده' : `اسم نفر ${faNumber.format(index + 2)}`}
                    placeholderTextColor={C.faint}
                    textAlign="right"
                  />
                  <Pressable accessibilityRole="button" accessibilityLabel={`حذف نفر ${faNumber.format(index + 2)}`} onPress={() => removeCompanionField(index)} style={styles.companionRemove}>
                    <X size={15} color={C.debt} />
                  </Pressable>
                </View>
                {splitByFamily && renderSubNames(
                  companion.name,
                  color,
                  companion.subs,
                  (subIndex, value) => changeCompanionSub(index, subIndex, value),
                  (subIndex) => removeCompanionSub(index, subIndex),
                  () => addCompanionSub(index),
                )}
              </View>
            );
          })}
        </View>

        <Pressable accessibilityRole="button" onPress={() => setNewCompanions((current) => [...current, { name: '', subs: [] }])} style={styles.addCompanionButton}>
          <UserPlus size={17} color={C.purpleDark} />
          <AppText style={styles.addCompanionText}>{splitByFamily ? 'افزودن خانواده' : 'افزودن نفر'}</AppText>
        </Pressable>

        {hasTooShortName && <AppText accessibilityLiveRegion="polite" style={styles.storyStepError}>هر اسم باید دست‌کم دو حرف باشد. ردیف‌های خالی نادیده گرفته می‌شوند.</AppText>}

        <View style={styles.storyStepActions}>
          <Pressable accessibilityRole="button" onPress={() => setStoryStep(1)} style={styles.storyBackButton}>
            <ArrowRight size={18} color={C.purpleDark} />
            <AppText style={styles.storyBackText}>مرحله قبل</AppText>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={cloudBusy || hasTooShortName} onPress={() => void createStory()} style={[styles.createStoryButtonGrow, (cloudBusy || hasTooShortName) && styles.saveButtonDisabled]}>
            <ButtonBusy busy={cloudBusy}><Check size={20} color="#FFFFFF" /></ButtonBusy>
            <AppText style={styles.saveButtonText}>{cloudBusy ? 'در حال ساختن…' : headcount === 1
              ? 'فعلاً فقط خودم'
              : `ساخت ماجرا برای ${faNumber.format(headcount)} نفر`}</AppText>
          </Pressable>
        </View>
      </>
    );
  }

  function renderStoriesDashboard() {
    const ongoing = stories.filter((story) => story.status === 'active');
    const completed = stories.filter((story) => story.status === 'completed');
    return (
      <>
        <View style={styles.dashboardHero}>
          <View style={styles.dashboardHeroIcon}><WalletCards size={27} color={C.purpleDark} /></View>
          <View style={styles.dashboardHeroCopy}><AppText style={styles.dashboardEyebrow}>ماجراهای من</AppText><AppText style={styles.dashboardTitle}>{ongoing.length
              ? `${faNumber.format(ongoing.length)} ماجرای در جریان`
              : completed.length ? 'همه ماجراهایت تمام شده' : 'هنوز ماجرایی نداری'}</AppText><AppText style={styles.dashboardText}>{ongoing.length
              ? 'یکی را باز کن تا خرج‌ها و حسابش را ببینی.'
              : 'هر وقت خرج مشترک تازه‌ای داشتی، یک ماجرای جدید بساز.'}</AppText></View>
        </View>
        <View style={styles.dashboardActions}>
          <Pressable accessibilityRole="button" onPress={openNewStory} style={styles.dashboardNewStory}><Plus size={19} color="#FFFFFF" /><AppText style={styles.dashboardNewStoryText}>ساخت ماجرای جدید</AppText></Pressable>
          <Pressable accessibilityRole="button" onPress={openJoinModal} style={styles.dashboardJoinStory}><UserPlus size={18} color={C.purpleDark} /><AppText style={styles.dashboardJoinStoryText}>پیوستن با کد</AppText></Pressable>
        </View>



        <View style={styles.dashboardSectionHead}><View style={styles.ongoingCount}><AppText style={styles.ongoingCountText}>{faNumber.format(ongoing.length)}</AppText></View><AppText style={styles.sectionTitle}>ماجراهای در جریان</AppText></View>
        <View style={styles.dashboardStoryList}>{ongoing.length ? ongoing.map(renderStoryCard) : <View style={styles.inlineEmpty}><AppText style={styles.inlineEmptyTitle}>ماجرای در جریانی نداری</AppText><AppText style={styles.inlineEmptyText}>یک ماجرای تازه بساز و خرج‌ها را ثبت کن.</AppText></View>}</View>

        {completed.length > 0 && (
          <>
            <View style={styles.dashboardSectionHead}><View style={styles.completedCount}><AppText style={styles.completedCountText}>{faNumber.format(completed.length)}</AppText></View><AppText style={styles.sectionTitle}>ماجراهای تمام‌شده</AppText></View>
            <View style={styles.dashboardStoryList}>{completed.map(renderStoryCard)}</View>
          </>
        )}
      </>
    );
  }

  function renderAccount() {
    return (
      <View style={styles.accountPage}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="حساب کاربری"
          accessibilityHint="نگه‌داشتن طولانی، وضعیت فنی تبلیغ‌ها را نشان می‌دهد"
          delayLongPress={800}
          onLongPress={() => { setAdPanelOpen((open) => !open); void Haptics.selectionAsync(); }}
          style={styles.accountHero}
        >
          <View style={styles.accountHeroIcon}><UserRound size={30} color="#FFFFFF" /></View>
          <View style={styles.accountHeroCopy}><AppText style={styles.accountTitle}>حساب من</AppText><AppText style={styles.accountSubtitle}>این‌ها را فقط برای این می‌پرسیم که بقیه بدانند دونگت را کجا بریزند.</AppText></View>
        </Pressable>
        {adPanelOpen && (
          <View style={styles.adPanel}>
            <View style={styles.adPanelHead}>
              <Pressable accessibilityRole="button" accessibilityLabel="بستن" onPress={() => setAdPanelOpen(false)}><X size={17} color={C.muted} /></Pressable>
              <AppText style={styles.adPanelTitle}>وضعیت تبلیغ‌ها</AppText>
            </View>
            {adInfo ? (
              <>
                <AppText style={styles.adPanelRow}>ماژول تپسل: {adInfo.moduleLinked ? 'متصل ✓' : 'متصل نیست ✗'}</AppText>
                <AppText style={styles.adPanelRow}>
                  اینترستیشیال: {adInfo.interstitial.ready ? 'آماده ✓' : adInfo.interstitial.requesting ? 'در حال درخواست…' : 'خالی'}
                </AppText>
                {adInfo.interstitial.lastError ? <AppText style={styles.adPanelError} selectable>{adInfo.interstitial.lastError}</AppText> : null}
                <AppText style={styles.adPanelRow}>
                  کارت همسان: {adInfo.nativeAd.loaded ? 'دریافت شد ✓' : adInfo.nativeAd.requesting ? 'در حال درخواست…' : 'نیامده'}
                </AppText>
                {adInfo.nativeAd.lastError ? <AppText style={styles.adPanelError} selectable>{adInfo.nativeAd.lastError}</AppText> : null}
                {!adInfo.interstitial.lastError && !adInfo.nativeAd.lastError && (
                  <AppText style={styles.adPanelHint}>تا این لحظه خطایی ثبت نشده.</AppText>
                )}
              </>
            ) : <AppText style={styles.adPanelHint}>در حال خواندن…</AppText>}
            <Pressable accessibilityRole="button" onPress={() => { retryAds(); showToast('آمادگی ویدئو بررسی شد'); }} style={styles.adPanelButton}>
              <AppText style={styles.adPanelButtonText}>تلاش دوباره</AppText>
            </Pressable>
            <AppText style={styles.adPanelHint}>این پنل فقط برای عیب‌یابی است. اگر خطایی اینجا بود، همان متن را برای پشتیبانی بفرست.</AppText>
          </View>
        )}
        {accountLoading ? <View style={styles.accountCard}><AppText style={styles.accountHint}>اطلاعات حساب در حال بارگذاری است…</AppText></View> : accountLoadFailed ? (
          <View style={styles.accountCard}>
            <View style={styles.deleteDialogIcon}><AlertTriangle size={25} color={C.debt} /></View>
            <AppText style={styles.accountSectionTitle}>اطلاعات حسابت خوانده نشد</AppText>
            <AppText style={styles.accountHint}>تا وقتی خوانده نشود اینجا را نشانت نمی‌دهیم، چون فرم خالی با حساب خالی اشتباه می‌شود و ذخیره‌اش شماره کارت ثبت‌شده‌ات را پاک می‌کند.</AppText>
            <Pressable accessibilityRole="button" onPress={() => void loadAccount()} style={({ pressed }) => [styles.accountSaveButton, pressed && styles.pressed]}>
              <AppText style={styles.accountSaveText}>تلاش دوباره</AppText>
            </Pressable>
          </View>
        ) : <View style={styles.accountCard}>
          <AppText style={styles.accountSectionTitle}>اطلاعات من</AppText>
          <AppText style={styles.accountLabel}>اسم تو <AppText style={styles.requiredMark}>*</AppText></AppText>
          <TextInput accessibilityLabel="اسم تو" value={accountName} onChangeText={setAccountName} placeholder="مثلاً امیر" placeholderTextColor={C.faint} style={styles.accountInput} textAlign="right" />
          <AppText style={styles.accountLabel}>شماره موبایل</AppText>
          {accountPhone ? (
            <View style={styles.readonlyField}>
              <AppText style={styles.readonlyValue}>{accountPhone}</AppText>
              <AppText style={styles.readonlyHint}>حسابت به این شماره وصل است. روی گوشی جدید با همین شماره وارد شو تا همه‌چیز برگردد.</AppText>
            </View>
          ) : phoneStage === 'idle' ? (
            <View style={styles.phoneLinkBox}>
              <AppText style={styles.phoneLinkTitle}>هنوز شماره‌ای ثبت نکرده‌ای</AppText>
              <AppText style={styles.phoneLinkText}>شماره دادن اجباری نیست، ولی اگر ندهی و گوشی‌ات عوض شود یا اپ را پاک کنی، همه‌چیز از دست می‌رود.</AppText>
              <TextInput
                accessibilityLabel="شماره موبایل برای ثبت"
                value={phoneInput}
                onChangeText={(value) => { setPhoneInput(toLatinDigits(value).slice(0, 11)); setPhoneError(''); }}
                placeholder="۰۹۱۲۱۲۳۴۵۶۷"
                placeholderTextColor={C.faint}
                keyboardType="phone-pad"
                maxLength={11}
                style={styles.phoneLinkInput}
                textAlign="center"
              />
              {phoneError ? <AppText style={styles.accountError}>{phoneError}</AppText> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: phoneBusy || !toIranPhone(phoneInput) }}
                disabled={phoneBusy || !toIranPhone(phoneInput)}
                onPress={() => void startPhoneLink()}
                style={({ pressed }) => [styles.phoneLinkButton, pressed && styles.pressed, (phoneBusy || !toIranPhone(phoneInput)) && styles.saveButtonDisabled]}
              >
                <ButtonBusy busy={phoneBusy}><Check size={16} color="#FFFFFF" /></ButtonBusy><AppText style={styles.phoneLinkButtonText}>{phoneBusy ? 'در حال ارسال…' : 'ارسال کد تأیید'}</AppText>
              </Pressable>
            </View>
          ) : (
            <View style={styles.phoneLinkBox}>
              <AppText style={styles.phoneLinkTitle}>کد پیامک‌شده را وارد کن</AppText>
              <AppText style={styles.phoneLinkText}>کد شش‌رقمی به {phonePending} فرستاده شد.</AppText>
              <TextInput
                accessibilityLabel="کد تأیید شماره موبایل"
                value={phoneOtp}
                onChangeText={(value) => { setPhoneOtp(toLatinDigits(value).slice(0, 6)); setPhoneError(''); }}
                placeholder="ــــــ"
                placeholderTextColor={C.faint}
                keyboardType="number-pad"
                maxLength={6}
                style={[styles.phoneLinkInput, styles.phoneOtpInput]}
                textAlign="center"
                autoFocus
              />
              <AppText style={styles.phoneLinkTimer}>{phoneSecondsLeft > 0
                ? `اعتبار کد: ${faNumber.format(phoneSecondsLeft)} ثانیه`
                : 'اعتبار کد تمام شد؛ دوباره کد بگیر.'}</AppText>
              {phoneError ? <AppText style={styles.accountError}>{phoneError}</AppText> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: phoneBusy || toLatinDigits(phoneOtp).length !== 6 }}
                disabled={phoneBusy || toLatinDigits(phoneOtp).length !== 6}
                onPress={() => void confirmPhoneLink()}
                style={({ pressed }) => [styles.phoneLinkButton, pressed && styles.pressed, (phoneBusy || toLatinDigits(phoneOtp).length !== 6) && styles.saveButtonDisabled]}
              >
                <ButtonBusy busy={phoneBusy}><Check size={16} color="#FFFFFF" /></ButtonBusy><AppText style={styles.phoneLinkButtonText}>{phoneBusy ? 'در حال بررسی…' : 'تأیید و ثبت شماره'}</AppText>
              </Pressable>
              <View style={styles.phoneLinkActions}>
                <Pressable accessibilityRole="button" onPress={cancelPhoneLink}><AppText style={styles.phoneLinkSecondary}>انصراف</AppText></Pressable>
                {phoneSecondsLeft === 0 && <Pressable accessibilityRole="button" disabled={phoneBusy} onPress={() => void startPhoneLink()}><AppText style={styles.phoneLinkSecondary}>ارسال دوباره کد</AppText></Pressable>}
              </View>
            </View>
          )}
          <AppText style={styles.accountLabel}>شماره کارت برای دریافت دونگ <AppText style={styles.optionalMark}>اختیاری</AppText></AppText>
          <TextInput accessibilityLabel="شماره کارت دریافت دونگ" value={accountCardNumber} onChangeText={(value) => setAccountCardNumber(normalizeDigits(value).slice(0, 16))} placeholder="۱۶ رقم بدون فاصله" placeholderTextColor={C.faint} keyboardType="number-pad" style={[styles.accountInput, styles.accountCardInput]} textAlign="center" />
          <AppText style={styles.accountHint}>رمز، CVV2 و تاریخ انقضا دریافت یا ذخیره نمی‌شوند.</AppText>
          {accountError ? <AppText style={styles.accountError}>{accountError}</AppText> : null}
          <Pressable accessibilityRole="button" disabled={accountSaving} onPress={() => void saveAccount()} style={({ pressed }) => [styles.accountSaveButton, pressed && styles.pressed, accountSaving && styles.saveButtonDisabled]}><ButtonBusy busy={accountSaving}><Check size={17} color="#FFFFFF" /></ButtonBusy><AppText style={styles.accountSaveText}>{accountSaving ? 'در حال ذخیره…' : 'ذخیره تغییرات'}</AppText></Pressable>
        </View>}

        <Pressable accessibilityRole="button" disabled={cloudBusy} onPress={() => setSignOutModal(true)} style={({ pressed }) => [styles.accountLogoutButton, pressed && styles.pressed, cloudBusy && { opacity: 0.65 }]}><LogOut size={18} color={C.debt} /><AppText style={styles.accountLogoutText}>خروج از حساب</AppText></Pressable>
        {/* Asked for after a release where the only way to know which build was
            on the phone was Android's own app-info screen. */}
        <AppText style={styles.versionLine}>دنگودونگ · نسخهٔ {faDigits(APP_VERSION)}</AppText>
        {/* The ad diagnostics panel is support tooling, not a feature. It stays
            reachable by long-pressing the header above, so nobody has to read
            "وضعیت فنی تبلیغ‌ها" and wonder whether it is something they broke. */}
      </View>
    );
  }

  function renderAdCard() {
    if (!slot) return null;
    const ad = adView.ad;
    const hint = slot === 'groups' ? 'برای دورهمی بعدی از فهرست افراد یک گروه قبلی استفاده کن.'
      : slot === 'expenses' ? 'برای مشاهدهٔ جزئیات و سهم هر نفر، روی خرج بزن.'
      : 'از بخش تسویه می‌توانی خلاصهٔ حساب را پیش از ارسال مرور کنی.';
    return (
      <View onLayout={adView.onSlotLayout} style={[styles.adCard, {minHeight:compact ? 144 : 100}, compact && ad && {flexDirection:'column',alignItems:'stretch'}]}>
        {ad ? <>
          {ad.iconUrl && !compact ? <Image source={{uri:ad.iconUrl}} accessible={false} style={styles.adCardImage} resizeMode="contain" /> : null}
          <View style={styles.adCardCopy}>
            <View style={styles.adCardTitleRow}>
              <View style={styles.adCardTag}><AppText style={styles.adCardTagText}>تبلیغ</AppText></View>
              <AppText numberOfLines={1} style={styles.adCardTitle}>{ad.title}</AppText>
            </View>
            {ad.description ? <AppText numberOfLines={2} style={styles.adCardText}>{ad.description}</AppText> : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`تبلیغ، ${ad.title}، ${ad.callToAction}`}
            onPress={() => reportNativeAdClick(ad.responseId)}
            style={({pressed}) => [styles.adCardCta, compact && {maxWidth:'100%', width:'100%'}, pressed && styles.pressed]}>
            <AppText numberOfLines={1} style={styles.adCardCtaText}>{ad.callToAction}</AppText>
          </Pressable>
        </> : <>
          <Sparkles size={20} color={C.purpleDark} />
          <AppText style={[styles.adCardText,{flex:1}]}>{hint}</AppText>
        </>}
      </View>
    );
  }

  function renderHome() {
    if (!complete) return renderIncomplete();
    const positive = currentBalance >= 0;
    return (
      <>
        <LinearGradient colors={['#573AC6', '#392291']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={styles.heroBlobOne} />
          <View style={styles.heroBlobTwo} />
          <View style={styles.heroCopy}>
            <View style={styles.heroTag}>
              <Sparkles size={14} color="#FFE49B" fill="#FFE49B" />
              <AppText style={styles.heroTagText}>حساب من</AppText>
            </View>
            {/* A balance of zero used to read "طلب داری ۰ تومان". */}
            <AppText style={styles.heroLabel}>{!expenses.length ? 'اولین خرج رو اضافه کن' : currentBalance === 0 ? 'حسابت صافه' : positive ? 'طلب داری' : 'بدهکاری'}</AppText>
            {currentBalance !== 0 && <AppText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} style={styles.heroAmount}>{formatMoney(Math.abs(currentBalance))}</AppText>}
            <AppText style={styles.heroHint}>{currentBalance === 0
              ? 'سهم هر نفر بعد از ثبت خرج محاسبه می‌شه.'
              : 'جزئیات هر پرداخت رو در تسویه ببین.'}</AppText>
          </View>
          {!compact && <Image source={require('./assets/dong-mascot-optimized.png')} style={styles.heroMascot} resizeMode="contain" />}
        </LinearGradient>
        {!storyCompleted && <Pressable accessibilityRole="button" style={styles.inlineAction} onPress={expenses.length ? ()=>setTab('settlement') : openExpenseModal}>
          <AppText style={styles.actionText}>{expenses.length ? (transfers.length ? `بررسی ${faNumber.format(transfers.length)} پرداخت باقی‌مانده`:'مشاهدهٔ تسویه') : '+ ثبت اولین خرج'}</AppText>
        </Pressable>}
        <View style={[styles.statsRow,compact && {flexDirection:'column'}]}>
          <View style={[styles.statCard, { backgroundColor: C.yellowPale }]}>
            <View style={[styles.statIcon, { backgroundColor: C.yellow }]}><ReceiptText size={20} color={C.ink} /></View>
            <View style={styles.statCopy}>
              <AppText style={styles.statLabel}>کل خرج ماجرا</AppText>
              <AppText style={styles.statValue}>{formatMoney(total)}</AppText>
            </View>
          </View>
          <View style={[styles.statCard, { backgroundColor: C.mintPale }]}>
            <View style={[styles.statIcon, { backgroundColor: C.mint }]}><Users size={20} color="#FFFFFF" /></View>
            <View style={styles.statCopy}>
              <AppText style={styles.statLabel}>اعضا</AppText>
              {/* "۴ نفر و ۴ حساب" reads like a glitch when the two match, and the
                  distinction only earns its place once somebody has a household. */}
              <AppText style={styles.statValue}>{totalShareUnits === members.length
                ? `${faNumber.format(members.length)} نفر`
                : `${faNumber.format(totalShareUnits)} نفر در ${faNumber.format(members.length)} حساب`}</AppText>
            </View>
          </View>
        </View>

        {renderAdCard()}
        <View style={styles.sectionHead}>
          {!storyCompleted ? <Pressable accessibilityRole="button" onPress={openNewMemberModal} style={styles.textButton}>
            <Plus size={15} color={C.purpleDark} /><AppText style={styles.textButtonLabel}>افزودن نفر</AppText>
          </Pressable> : <View style={styles.completedBadge}><Check size={11} color={C.mintDark} /><AppText style={styles.completedBadgeText}>تمام‌شده</AppText></View>}
          <View style={styles.sectionTitleWrap}>
            <AppText style={styles.sectionEyebrow}>{storyName}</AppText>
            <AppText style={styles.sectionTitle}>اعضای این ماجرا</AppText>
          </View>
        </View>

        <View style={styles.membersStrip}>
          {members.map((member) => {
            const balance = balances.find((item) => item.memberId === member.id)?.amount ?? 0;
            return (
              <Pressable key={member.id} accessibilityRole="button" accessibilityLabel={`ویرایش ${member.name}`} accessibilityState={{ disabled: (!canManageGuests && !member.isMe) || storyCompleted }} onPress={() => openMemberEditor(member)} style={({ pressed }) => [styles.memberCard, pressed && (canManageGuests || member.isMe) && !storyCompleted && styles.pressed]}>
                <Avatar member={member} size={48} />
                <View style={styles.memberCardCopy}>
                  <View style={styles.nameRow}>
                    {(canManageGuests || member.isMe) && !storyCompleted && <Pencil size={12} color={C.faint} />}
                    {member.isMe && member.name.trim() !== 'من' && <View style={styles.meBadge}><AppText style={styles.meText}>من</AppText></View>}
                    <AppText style={styles.memberCardName}>{member.name}</AppText>
                  </View>
                  <AppText style={[styles.memberBalance, { color: balance === 0 ? C.muted : balance > 0 ? C.mintDark : C.debt }]}>
                    {balance === 0 ? (member.isMe ? 'حسابت صاف است' : 'حسابش صاف است') : `${balance > 0 ? 'طلبکار' : 'بدهکار'} · ${faNumber.format(Math.abs(balance))}`}
                  </AppText>
                  {/* "۱ سهم" on a one-person account is accounting vocabulary with
                      nothing to say. It only means something above one. */}
                  {(member.shareUnits ?? 1) > 1 && <View style={styles.memberUnitsBadge}><Users size={11} color={C.purpleDark} /><AppText style={styles.memberUnitsText}>دونگ {faNumber.format(member.shareUnits ?? 1)} نفر</AppText></View>}
                  {(member.shareUnits ?? 1) > 1 && <AppText numberOfLines={2} style={styles.householdNamesPreview}>{member.householdMembers?.length ? member.householdMembers.join('، ') : 'برای ثبت اسم افراد، کارت را بزن'}</AppText>}
                </View>
              </Pressable>
            );
          })}
        </View>

        {members.length === 1 && !storyCompleted && (
          <View style={styles.loneMemberNotice}>
            <AppText style={styles.loneMemberTitle}>فعلاً فقط خودت توی این ماجرایی</AppText>
            <AppText style={styles.loneMemberText}>بقیه را دعوت کن به این ماجرا تا دونگ بین همه تقسیم شود. هر کس اپ ندارد، خودت اسمش را ثبت کن.</AppText>
            <View style={styles.loneMemberActions}>
              <Pressable accessibilityRole="button" onPress={() => { openNewMemberModal(); setMemberMode('invite'); }} style={styles.loneMemberButton}>
                <UserPlus size={17} color="#FFFFFF" />
                <AppText style={styles.loneMemberButtonText}>دعوت با کد</AppText>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={openNewMemberModal} style={styles.loneMemberSecondary}>
                <Plus size={16} color={C.purpleDark} />
                <AppText style={styles.loneMemberSecondaryText}>خودم ثبت می‌کنم</AppText>
              </Pressable>
            </View>
          </View>
        )}

        {members.length>1 && <Pressable accessibilityRole="button" style={styles.inlineAction} onPress={()=>{
          openNewStory();setNewStoryName(storyName+' جدید');setNewStoryTemplate(storyTemplate);
          setSplitByFamily(members.some(m=>(m.shareUnits??1)>1));
          setOwnerSubNames(currentMember?.householdMembers?.slice(1)??[]);
          setNewCompanions(members.filter(m=>!m.isMe).map(m=>({name:m.name,subs:m.householdMembers?.slice(1)??[]})));
        }}><AppText style={styles.actionText}>گروه جدید با همین اسم‌ها</AppText>
          <AppText style={styles.helperText}>همراه‌ها مهمان می‌شوند. حساب‌ها و خرج‌ها منتقل نمی‌شوند.</AppText></Pressable>}
        <View style={styles.sectionHeadSimple}>
          <Pressable accessibilityRole="button" onPress={() => setTab('expenses')}>
            <AppText style={styles.seeAll}>دیدن همه</AppText>
          </Pressable>
          <AppText style={styles.sectionTitle}>آخرین خرج‌ها</AppText>
        </View>
        <View style={styles.expenseList}>
          {expenses.length ? expenses.slice(0, 3).map(renderExpense) : (
            <View style={styles.inlineEmpty}>
              <AppText style={styles.inlineEmptyTitle}>هنوز خرجی ثبت نشده</AppText>
              <AppText style={styles.inlineEmptyText}>{storyCompleted ? 'این ماجرا بدون هیچ خرجی به پایان رسیده است.' : 'اولین خرج را ثبت کن تا دونگ‌ها محاسبه شوند.'}</AppText>
              {!storyCompleted && <Pressable accessibilityRole="button" style={styles.inlineEmptyButton} onPress={openExpenseModal}><Plus size={17} color="#FFFFFF" /><AppText style={styles.inlineEmptyButtonText}>ثبت اولین خرج</AppText></Pressable>}
            </View>
          )}
        </View>
        {storyCompleted ? (
          <View style={styles.finishedNotice}><View style={styles.finishedNoticeIcon}><Check size={20} color={C.mintDark} /></View><View style={styles.finishedNoticeCopy}><AppText style={styles.finishedNoticeTitle}>این ماجرا تمام شده</AppText><AppText style={styles.finishedNoticeText}>همه‌چیزش می‌ماند تا هر وقت خواستی ببینی، ولی دیگر نمی‌شود خرج تازه اضافه کرد.</AppText></View></View>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setFinishModal(true)} style={styles.finishStoryButton}><Check size={19} color={C.mintDark} /><View style={styles.finishStoryCopy}><AppText style={styles.finishStoryTitle}>اتمام ماجرا</AppText><AppText style={styles.finishStoryText}>وقتی همه خرج‌ها ثبت شد و همه تسویه کردند، ماجرا را ببند.</AppText></View></Pressable>
        )}
        {canManageGuests && <Pressable accessibilityRole="button" onPress={() => setDeleteStoryModal(true)} style={styles.deleteStoryButton}><Trash2 size={18} color={C.debt} /><View style={styles.finishStoryCopy}><AppText style={styles.deleteStoryTitle}>حذف ماجرا</AppText><AppText style={styles.finishStoryText}>همه خرج‌ها، اعضا و تسویه‌های این ماجرا حذف می‌شوند.</AppText></View></Pressable>}
      </>
    );
  }

  function renderExpenses() {
    return (
      <>
        <View style={styles.pageIntro}>
          <View style={styles.pageIcon}><ReceiptText size={26} color={C.purpleDark} /></View>
          <View style={styles.pageIntroCopy}>
            <AppText style={styles.pageTitle}>خرج‌های این ماجرا</AppText>
            <AppText style={styles.pageSubtitle}>{expenseFilter === 'all'
              ? `${faNumber.format(expenses.length)} خرج · جمعاً ${formatMoney(total)}`
              : `${faNumber.format(filteredExpenses.length)} از ${faNumber.format(expenses.length)} خرج · ${formatMoney(filteredTotal)}`}</AppText>
          </View>
        </View>

        {/* Filters over a list you can take in at a glance are three controls
            that do nothing yet, and they arrive before the list itself. */}
        {/* The chips are hidden on short lists, so they must also appear
            whenever one of them is still on — otherwise deleting expenses down
            past the threshold leaves an empty screen and no way to clear it. */}
        {(expenses.length > 4 || expenseFilter !== 'all') && (
          <View style={styles.filterRow}>
            {([
              { id: 'all', label: 'همه' },
              { id: 'week', label: 'این هفته' },
              { id: 'mine', label: 'پرداخت‌های من' },
            ] as const).map((filter) => {
              const active = expenseFilter === filter.id;
              return <Pressable key={filter.id} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => setExpenseFilter(filter.id)} style={[styles.filterChip, active && styles.filterChipActive]}><AppText style={active ? styles.filterChipActiveText : styles.filterChipText}>{filter.label}</AppText></Pressable>;
            })}
          </View>
        )}
        <View style={styles.expenseList}>{filteredExpenses.length ? filteredExpenses.map(renderExpense) : (
          <View style={styles.inlineEmpty}><AppText style={styles.inlineEmptyTitle}>{expenseFilter === 'all' ? 'هنوز خرجی ثبت نشده' : 'اینجا چیزی نیست'}</AppText><AppText style={styles.inlineEmptyText}>{expenseFilter === 'mine'
            ? 'هنوز پرداختی با حساب تو ثبت نشده.'
            : expenseFilter === 'week'
              ? 'در هفت روز گذشته خرجی ثبت نشده؛ فیلتر «همه» را ببین.'
              : 'با دکمه «خرج جدید» شروع کن.'}</AppText></View>
        )}</View>
      </>
    );
  }

  function renderIncomplete() {
    return <View style={styles.emptyCard}><AppText style={styles.emptyTitle}>مانده‌ها هنوز کامل نیست</AppText>
      <AppText style={styles.emptyText}>برای جلوگیری از محاسبه اشتباه، اطلاعات را دوباره بگیر.</AppText>
      <Pressable accessibilityRole="button" onPress={()=>void syncFromCloud()} style={styles.primaryStoryButton}><AppText style={styles.primaryStoryButtonText}>تلاش دوباره</AppText></Pressable></View>;
  }
  function renderSettlement() {
    if (!complete) return renderIncomplete();
    // Nobody can transfer money to someone whose card they cannot see, so ask
    // for it right where the need shows up rather than hiding it in settings.
    // …and only when somebody is actually about to pay this reader. Otherwise
    // a form for a question nobody asked pushed the settlement plan — the whole
    // point of the screen — below the fold.
    const someoneOwesMe = transfers.some((transfer) => transfer.toId === currentMember?.id);
    const needsOwnCard = !accountLoading && !accountLoadFailed && !savedCardNumber.trim() && Boolean(currentUserId) && someoneOwesMe;
    const typedCardDigits = normalizeDigits(accountCardNumber).length;
    // Saving a partial number just bounces off the 16-digit rule, so keep the
    // button off until it can actually succeed.
    const cardPromptReady = typedCardDigits === 16 && !accountSaving;
    return (
      <>
        <View style={styles.settlementHero}>
          <View style={styles.settlementConfettiOne} />
          <View style={styles.settlementConfettiTwo} />
          <View style={styles.settlementHeroIcon}><HandCoins size={30} color={C.purpleDark} /></View>
          <View style={styles.settlementHeroCopy}>
            <AppText style={styles.settlementKicker}>{currentBalance===0?'حساب من صاف است':(currentBalance>0?'طلب من ‌ ':'بدهی من ‌ ')+formatMoney(Math.abs(currentBalance))}</AppText>
            <AppText style={styles.settlementHeadline}>{transfers.length
              ? `${faNumber.format(transfers.length)} پرداخت مانده تا حساب همه صاف شود`
              : 'حساب همه صاف است'}</AppText>
            <AppText style={styles.settlementDescription}>{transfers.length
              ? 'پرداخت نقدی یا کارت‌به‌کارت رو بعد از انجامش اینجا ثبت کن.'
              : 'حساب همه با هم صاف است. تا خرج تازه‌ای ثبت نشود، اینجا کاری نداری.'}</AppText>
          </View>
        </View>



        {expenses.length>0 && <Pressable accessibilityRole="button" style={styles.inlineAction} onPress={()=>setSharing(true)}><AppText style={styles.actionText}>اشتراک خلاصهٔ حساب</AppText></Pressable>}
        {sharing && <ShareSummary makeText={named=>summary(named?storyName:'',members,expenses,transfers)} onClose={()=>setSharing(false)}/>}
        {/* "کمینه قطعی" was the algorithm describing itself. Whether the plan is
            provably minimal or merely direct changes nothing the user has to do. */}
        {transfers.length > 0 && (
          <View style={styles.sectionHeadSimple}>
            <AppText style={styles.sectionTitle}>چه کسی به چه کسی پول بدهد</AppText>
          </View>
        )}
        <View style={styles.transferList}>
          {transfers.length === 0 ? (
            <View style={styles.emptyCard}>
              <Image source={require('./assets/dong-mascot-optimized.png')} style={styles.emptyMascot} resizeMode="contain" />
              <AppText style={styles.emptyTitle}>همه‌چی حسابه!</AppText>
              <AppText style={styles.emptyText}>هیچ پرداختی باقی نمونده.</AppText>
            </View>
          ) : transfers.map((transfer, index) => {
            const from = memberById(transfer.fromId);
            const to = memberById(transfer.toId);
            const toCard = memberCards[transfer.toId];
            return (
              <View style={styles.transferCard} key={`${transfer.fromId}-${transfer.toId}-${index}`}>
                <View style={styles.stepBadge}><AppText style={styles.stepNumber}>{faNumber.format(index + 1)}</AppText></View>
                <View style={styles.transferPeople}>
                  <View style={styles.transferPerson}><Avatar member={from} size={44} /><AppText style={styles.transferName}>{from?.isMe ? 'من' : from?.name}</AppText><AppText style={styles.transferRole}>می‌دهد به</AppText></View>
                  <View style={styles.transferArrow}><ArrowLeft size={23} color={C.purpleDark} strokeWidth={2.5} /></View>
                  <View style={styles.transferPerson}><Avatar member={to} size={44} /><AppText style={styles.transferName}>{to?.isMe ? 'من' : to?.name}</AppText><AppText style={styles.transferRole}>می‌گیرد</AppText></View>
                </View>
                <View style={styles.transferDivider} />
                {toCard ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`کپی شماره کارت ${to?.name}`}
                    onPress={() => void copyCardNumber(toCard, to?.name ?? '')}
                    style={({ pressed }) => [styles.transferCardRow, pressed && styles.pressed]}
                  >
                    <View style={styles.transferCardCopyIcon}><Copy size={15} color={C.purpleDark} /></View>
                    <View style={styles.transferCardCopy}>
                      <AppText style={styles.transferCardLabel}>کارت {to?.name}</AppText>
                      <AppText selectable style={styles.transferCardNumber}>{formatCardNumber(toCard)}</AppText>
                    </View>
                  </Pressable>
                ) : (
                  <View style={styles.transferCardMissing}>
                    <AppText style={styles.transferCardMissingText}>{memberCardsFailed && to?.kind !== 'guest'
                      ? 'شماره کارت‌ها این بار خوانده نشد. صفحه تسویه را دوباره باز کن.'
                      : to?.isMe
                        ? 'شماره کارت اختیاریه. اگر پول رو گرفتی، دریافت رو ثبت کن.'
                        : to?.kind === 'guest'
                          ? `${to?.name} در اپ نیست؛ پرداخت نقدی رو هم می‌تونی ثبت کنی.`
                          : `${to?.name} هنوز شماره کارتی ثبت نکرده.`}</AppText>
                  </View>
                )}
                <View style={styles.transferFooter}>
                  {/* The same button used to say "پرداخت کردم" on every row, even
                      the rows where the reader is the one being paid. */}
                  {(canManageGuests || from?.isMe || to?.isMe) && <Pressable accessibilityRole="button" accessibilityLabel={`ثبت پرداخت ${formatMoney(transfer.amount)} از ${from?.name} به ${to?.name}`} accessibilityState={{ disabled: cloudBusy }} disabled={cloudBusy} style={[styles.paidButton, cloudBusy && styles.saveButtonDisabled]} onPress={() => {paymentKey.current=randomUUID();setPendingTransfer(transfer)}}>
                    <Check size={16} color={C.purpleDark} /><AppText style={styles.paidButtonText}>{from?.isMe ? 'پرداخت کردم' : to?.isMe ? 'دریافت کردم' : 'پرداخت شد'}</AppText>
                  </Pressable>}
                  <Pressable accessibilityRole="button" accessibilityLabel="کپی مبلغ به تومان" onPress={()=>{void Clipboard.setStringAsync(String(transfer.amount)).then(()=>showToast('مبلغ به تومان کپی شد')).catch(()=>showError('امکان کپی نیست'));}} style={styles.transferAmountBox}>
                    <AppText style={styles.transferAmountLabel}>کپی مبلغ</AppText>
                    <AppText style={styles.transferAmount}>{formatMoney(transfer.amount)}</AppText>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
        {Platform.OS!=='web' && transfers.length>0 && <Pressable accessibilityRole="button" style={styles.inlineAction} onPress={reminder.toggle}><AppText style={styles.actionText}>{reminder.scheduled?'لغو یادآوری':'فردا یادآوری کن'}</AppText></Pressable>}
        {payments.length>0 && <View style={styles.entryPanel}>
          <AppText style={styles.sectionTitle}>تاریخچهٔ پرداخت‌ها</AppText>
          {[...payments].reverse().map(p=><View key={p.id}>
            <AppText style={styles.helperText}>{p.reverses?'اصلاح · ':''}{memberById(p.fromId)?.name} به {memberById(p.toId)?.name} · {formatMoney(p.amount)} · {p.createdAt}</AppText>
            {currentUserId && p.enteredBy===currentUserId && !p.reverses && !payments.some(x=>x.reverses===p.id) &&
              <Pressable accessibilityRole="button" style={styles.inlineAction} onPress={()=>{paymentKey.current=randomUUID();setPendingTransfer({fromId:p.toId,toId:p.fromId,amount:p.amount,reverses:p.id});}}><AppText style={styles.actionText}>اصلاح ثبت اشتباه</AppText></Pressable>}
          </View>)}
        </View>}
        {!transfers.length && payments.length>0 && Platform.OS!=='web' && <Pressable accessibilityRole="button" style={styles.inlineAction} onPress={async()=>{
          try{const review=await import('expo-store-review'); if(await review.isAvailableAsync())return await review.requestReview();}catch{}
          showToast('امتیازدهی از صفحهٔ برنامه در فروشگاه در دسترسه.');
        }}><AppText style={styles.actionText}>ثبت نظر دربارهٔ دنگودونگ</AppText></Pressable>}
        <AppText style={styles.helperText}>ماندهٔ همهٔ اعضا</AppText>
        <View style={styles.balanceSummary}>
          {balances.map((balance) => {
            const member = memberById(balance.memberId);
            const positive = balance.amount >= 0;
            return (
              <View key={balance.memberId} style={styles.balancePill}>
                <Avatar member={member} size={34} />
                <View style={styles.balancePillCopy}>
                  <AppText style={styles.balancePillName}>{member?.name}</AppText>
                  {/* A leading + or − is a maths convention, not a Persian one.
                      The words say the same thing without needing to be taught. */}
                  <AppText style={[styles.balancePillValue, { color: positive ? C.mintDark : C.debt }]}>
                    {balance.amount === 0
                      ? (member?.isMe ? 'حسابت صاف است' : 'حسابش صاف است')
                      : `${faNumber.format(Math.abs(balance.amount))} ${positive ? 'طلبکار' : 'بدهکار'}`}
                  </AppText>
                </View>
              </View>
            );
          })}
        </View>

        {needsOwnCard && (
          <View style={styles.cardPrompt}>
            <View style={styles.cardPromptHead}>
              <View style={styles.cardPromptIcon}><WalletCards size={22} color={C.purpleDark} /></View>
              <View style={styles.cardPromptCopy}>
                <AppText style={styles.cardPromptTitle}>شماره کارتت را ثبت کن</AppText>
                <AppText style={styles.cardPromptText}>تا وقتی ثبت نکنی، بقیه نمی‌دانند دونگت را به کدام کارت بریزند.</AppText>
              </View>
            </View>
            <TextInput
              accessibilityLabel="شماره کارت برای دریافت دونگ"
              value={accountCardNumber}
              onChangeText={(value) => { setAccountCardNumber(normalizeDigits(value).slice(0, 16)); setAccountError(''); }}
              placeholder="۱۶ رقم بدون فاصله"
              placeholderTextColor={C.faint}
              keyboardType="number-pad"
              style={styles.cardPromptInput}
              textAlign="center"
            />
            {accountError ? <AppText style={styles.accountError}>{accountError}</AppText> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !cardPromptReady }}
              disabled={!cardPromptReady}
              onPress={() => {
                if (!accountName.trim()) {
                  setTab('account');
                  showToast('اول نامت را در حساب کاربری کامل کن.');
                  return;
                }
                void saveAccount();
              }}
              style={({ pressed }) => [styles.cardPromptButton, pressed && styles.pressed, !cardPromptReady && styles.saveButtonDisabled]}
            >
              <Check size={18} color="#FFFFFF" />
              <AppText style={styles.cardPromptButtonText}>{accountSaving ? 'در حال ذخیره…' : 'ثبت شماره کارت'}</AppText>
            </Pressable>
            <AppText style={styles.cardPromptHint}>{typedCardDigits > 0 && typedCardDigits < 16
              ? `${faNumber.format(typedCardDigits)} از ۱۶ رقم وارد شده.`
              : 'فقط شماره کارت. رمز و CVV2 و تاریخ انقضا را نه می‌پرسیم نه ذخیره می‌کنیم.'}</AppText>
          </View>
        )}
      </>
    );
  }

  if (!storyName) {
    return (
      <View style={[styles.safeArea, { paddingTop: insets.top }]}>
        <StatusBar style="auto" />
        {/* "حساب من" lives on the bottom nav, and the bottom nav only exists
            once there is a story. Somebody who has just installed the app was
            therefore unable to reach the one screen that tells them their data
            disappears without a phone number — the very first thing they should
            be able to fix. */}
        <View style={styles.welcomeBrand}>
          {tab === 'account' ? (
            <Pressable accessibilityRole="button" accessibilityLabel="بازگشت" onPress={() => setTab('home')} style={styles.iconButton}><ArrowRight size={21} color={C.ink} /></Pressable>
          ) : <View style={styles.iconButtonPlaceholder} />}
          <View style={styles.welcomeBrandCopy}>
            <View style={styles.brandCopy}><AppText style={styles.brandName}>دنگودونگ</AppText><AppText style={styles.brandTagline}>خرج کن، راحت تسویه کن</AppText></View>
            <View style={styles.brandMark}><WalletCards size={23} color="#FFFFFF" /></View>
          </View>
          {tab === 'account' ? <View style={styles.iconButtonPlaceholder} /> : (
            <Pressable accessibilityRole="button" accessibilityLabel="حساب من" onPress={() => { setTab('account'); void loadAccount(); }} style={styles.iconButton}><UserRound size={21} color={C.ink} /></Pressable>
          )}
        </View>
        {tab === 'account' ? (
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {renderAccount()}
            <View style={{ height: (keyboardVisible ? keyboardInset : insets.bottom) + 40 }} />
          </ScrollView>
        ) : storiesLoading ? <View style={styles.storiesLoading}><AppText style={styles.welcomeTitle}>ماجراها در حال بارگذاری‌اند…</AppText><AppText style={styles.welcomeText}>چند لحظه صبر کن تا اطلاعات حسابت دریافت شود.</AppText></View> : storiesError ? <View style={styles.storiesLoading}><View style={styles.deleteDialogIcon}><AlertTriangle size={27} color={C.debt} /></View><AppText style={styles.welcomeTitle}>اطلاعاتت دریافت نشد</AppText><AppText style={styles.welcomeText}>{storiesError}</AppText><Pressable accessibilityRole="button" style={styles.primaryStoryButton} onPress={() => void syncFromCloud()}><AppText style={styles.primaryStoryButtonText}>تلاش دوباره</AppText></Pressable></View> : <ScrollView contentContainerStyle={styles.welcomeContent} showsVerticalScrollIndicator={false}>
          <View style={styles.welcomeVisual}>
            <View style={styles.welcomeGlow} />
            <Image source={require('./assets/dong-mascot-optimized.png')} style={styles.welcomeMascot} resizeMode="contain" />
          </View>
          <View style={styles.welcomeCopy}>
            <AppText style={styles.welcomeTitle}>دُنگ هر نفر چقدر شد؟</AppText>
            <AppText style={styles.welcomeText}>خرج رو وارد کن، سهم هر نفر رو ببین.{"\n"}برای کل جمع، یک گوشی کافیه.</AppText>
          </View>
          <Pressable accessibilityRole="button" style={styles.primaryStoryButton} onPress={openNewStory}>
            <Plus size={21} color="#FFFFFF" />
            <AppText style={styles.primaryStoryButtonText}>شروع تقسیم هزینه</AppText>
          </Pressable>
          <Pressable accessibilityRole="button" style={styles.secondaryStoryButton} onPress={openJoinModal}>
            <UserPlus size={20} color={C.purpleDark} />
            <AppText style={styles.secondaryStoryButtonText}>کد دعوت دارم</AppText>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{expanded:example}} style={[styles.inlineAction,{width:'100%'}]} onPress={()=>setExample(v=>!v)}>
            <AppText style={styles.actionText}>{example?'بستن مثال':'مثال شام سه‌نفره را ببین'}</AppText>
          </Pressable>
          {example && <View style={styles.entryPanel}>
            <AppText style={styles.actionText}>شام جمعه · ۴۵۰٬۰۰۰ تومان</AppText>
            <AppText style={styles.helperText}>تو کل پول شام رو دادی. سهم هر نفر ۱۵۰٬۰۰۰ تومنه. سارا و مهدی هر کدوم همین مبلغ رو به تو می‌دن.</AppText>
          </View>}
        </ScrollView>}

        <Modal visible={storyModal} animationType={reduceMotion?"none":"slide"} transparent onRequestClose={() => setStoryModal(false)}>
          {storyModal && (
          <View style={[styles.modalBackdrop, { paddingBottom: bottomInset }]}>
              <View style={[styles.storySheet, { height: sheetHeight }]} accessibilityViewIsModal>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <Pressable accessibilityRole="button" accessibilityLabel="بستن" style={styles.sheetClose} onPress={() => setStoryModal(false)}><X size={21} color={C.ink} /></Pressable>
                <View style={styles.sheetHeaderCopy}><AppText style={styles.sheetTitle}>ماجرای جدید</AppText><AppText style={styles.sheetSubtitle}>{storyStep === 1 ? 'مرحله ۱ از ۲ · موضوع دونگ‌هات' : 'مرحله ۲ از ۲ · چه کسانی هستند'}</AppText></View>
                <View style={styles.sheetSpark}><Sparkles size={20} color={C.purpleDark} /></View>
              </View>
              <ScrollView
                style={styles.sheetScroll}
                contentContainerStyle={styles.storyForm}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {renderStorySheetBody()}
              </ScrollView>
            </View>
          </View>
          )}
        </Modal>
        {renderFamilyInfoModal()}
        <Modal visible={joinModal} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setJoinModal(false)}>
          {joinModal && (
          <ScrollView style={styles.centeredScroll} contentContainerStyle={[styles.centeredBackdropContent, { paddingBottom: 22 + bottomInset }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.dialog} accessibilityViewIsModal>
              <View style={styles.dialogIcon}><UserPlus size={26} color={C.purpleDark} /></View>
              <AppText style={styles.dialogTitle}>پیوستن به ماجرا</AppText>
              <AppText style={styles.dialogText}>کدی را که سازنده ماجرا برایت فرستاده وارد کن.</AppText>
              <TextInput autoCapitalize="characters" autoCorrect={false} maxLength={8} style={[styles.formInput, styles.joinCodeInput]} value={joinCode} onChangeText={(value) => setJoinCode(value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())} placeholder="کد ۸ کاراکتری" placeholderTextColor={C.faint} textAlign="center" autoFocus />
              {joinFamilyOpen || joinHouseholdNameInputs.length > 0 ? (
                <>
                  <View style={styles.memberUnitsField}><View style={styles.memberUnitsFieldCopy}><AppText style={styles.formLabelNoMargin}>روی هم چند نفرید؟</AppText><AppText style={styles.formHelper}>شامل خودت؛ حداکثر ۱۲ نفر</AppText></View><TextInput accessibilityLabel="تعداد نفرات حساب" style={styles.memberUnitsInput} value={joinUnits ? faNumber.format(Number(joinUnits)) : ''} onChangeText={(value) => { const normalized = normalizeDigits(value).replace(/^0+/, '').slice(0, 2); const count = Math.min(12, Math.max(1, Number(normalized || 1))); setJoinUnits(normalized); setJoinHouseholdNameInputs((current) => Array.from({ length: count - 1 }, (_, index) => current[index] ?? '')); }} placeholder="۲" placeholderTextColor={C.faint} keyboardType="number-pad" textAlign="center" /></View>
                  {joinHouseholdNameInputs.map((value, index) => <View key={`join-home-${index}`} style={styles.familyInputRow}><AppText style={styles.familyInputLabel}>نفر {faNumber.format(index + 2)}</AppText><TextInput value={value} onChangeText={(text) => setJoinHouseholdNameInputs((current) => current.map((item, itemIndex) => itemIndex === index ? text : item))} style={styles.familyNameInput} placeholder={`اسم نفر ${faNumber.format(index + 2)}`} placeholderTextColor={C.faint} textAlign="right" /></View>)}
                </>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => { setJoinFamilyOpen(true); setJoinUnits('2'); setJoinHouseholdNameInputs(['']); setFamilyInfoModal(true); }} style={styles.splitDisclosure}>
                  <AppText style={styles.splitDisclosureText}>با خانواده‌ات می‌آیی؟</AppText>
                </Pressable>
              )}
              <View style={styles.dialogActions}>
                <Pressable accessibilityRole="button" style={styles.dialogCancel} onPress={() => setJoinModal(false)}><AppText style={styles.dialogCancelText}>انصراف</AppText></Pressable>
                <Pressable accessibilityRole="button" disabled={!joinCode.trim() || joinHouseholdNameInputs.some((name) => name.trim().length < 2) || cloudBusy} style={[styles.dialogAdd, (!joinCode.trim() || joinHouseholdNameInputs.some((name) => name.trim().length < 2) || cloudBusy) && styles.saveButtonDisabled]} onPress={joinStory}><ButtonBusy busy={cloudBusy}><UserPlus size={18} color="#FFFFFF" /></ButtonBusy><AppText style={styles.dialogAddText}>{cloudBusy ? 'در حال پیوستن…' : 'پیوستن'}</AppText></Pressable>
              </View>
            </View>
          </ScrollView>
          )}
        </Modal>
        {renderToast()}
      </View>
    );
  }

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top }]}>
      <StatusBar style="auto" />
      {/* The back arrow and the bell used to share one slot, so the only way
          into notifications disappeared on most screens. The bell has its own
          corner now, and the empty view keeps the title centred without it. */}
      <View style={styles.topBar}>
        {canGoBackInApp ? (
          <Pressable accessibilityRole="button" accessibilityLabel="بازگشت به صفحه قبل" onPress={goBackInApp} style={styles.iconButton}><ArrowRight size={21} color={C.ink} /></Pressable>
        ) : <View style={styles.iconButtonPlaceholder} />}
        {storiesHome ? (
          <View style={styles.brand}>
            <View style={styles.brandCopy}><AppText style={styles.brandName}>دنگودونگ</AppText><AppText style={styles.brandTagline}>خرج کن، راحت تسویه کن</AppText></View>
            <View style={styles.brandMark}><WalletCards size={23} color="#FFFFFF" /></View>
          </View>
        ) : (
          /* The brand tagline sat here on every screen. The name of the outing
             you are looking at is more use, and doubles as the switcher that
             used to hide behind an unlabelled "..." icon. */
          <Pressable accessibilityRole="button" accessibilityLabel="تعویض ماجرا" onPress={() => setStorySwitcher(true)} style={({ pressed }) => [styles.brand, pressed && styles.pressed]}>
            <View style={styles.brandCopy}>
              <AppText numberOfLines={1} style={styles.headerStoryName}>{storyName}</AppText>
              <AppText style={styles.brandTagline}>تعویض ماجرا</AppText>
            </View>
            <View style={styles.brandMark}><WalletCards size={23} color="#FFFFFF" /></View>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" accessibilityLabel={`اعلان‌ها، ${faNumber.format(notificationItems.length)} مورد`} onPress={() => setNotificationsModal(true)} style={styles.iconButton}><Bell size={21} color={C.ink} />{notificationItems.length > 0 && <View style={styles.notificationBadge}><AppText style={styles.notificationBadgeText}>{faNumber.format(notificationItems.length)}</AppText></View>}</Pressable>
      </View>

      <ScrollView key={screen} {...adView.scrollProps} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {storiesHome ? renderStoriesDashboard() : (
          <>
            {tab === 'home' && renderHome()}
            {tab === 'expenses' && renderExpenses()}
            {tab === 'settlement' && renderSettlement()}
            {tab === 'account' && renderAccount()}
          </>
        )}
        {(storiesHome || tab === 'expenses') && renderAdCard()}
        {/* Extra room so account fields stay scrollable above the keyboard. */}
        <View style={{ height: (keyboardVisible ? keyboardInset : insets.bottom) + 118 }} />
      </ScrollView>

      {renderToast()}

      {/* The nav floats above the content, so with the keyboard up it would
          otherwise hover over the keyboard and cover the field being typed in. */}
      {!keyboardVisible && <View style={[styles.bottomNav, { bottom: insets.bottom + 10 }]}>
        <Pressable accessibilityRole="tab" accessibilityState={{ selected: !storiesHome && tab === 'home' }} onPress={() => { setStoriesHome(false); setTab('home'); }} style={styles.navItem}>
          <View style={[styles.navIconWrap, !storiesHome && tab === 'home' && styles.navIconWrapActive]}><Home size={21} color={!storiesHome && tab === 'home' ? C.purpleDark : C.faint} fill={!storiesHome && tab === 'home' ? C.purplePale : 'transparent'} /></View>
          <AppText style={[styles.navLabel, !storiesHome && tab === 'home' && styles.navLabelActive]}>خانه</AppText>
        </Pressable>
        <Pressable accessibilityRole="tab" accessibilityState={{ selected: !storiesHome && tab === 'expenses' }} onPress={() => { setStoriesHome(false); setTab('expenses'); }} style={styles.navItem}>
          <View style={[styles.navIconWrap, tab === 'expenses' && styles.navIconWrapActive]}><ReceiptText size={21} color={tab === 'expenses' ? C.purpleDark : C.faint} /></View>
          <AppText style={[styles.navLabel, tab === 'expenses' && styles.navLabelActive]}>خرج‌ها</AppText>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="ثبت خرج جدید" onPress={openExpenseModal} style={({ pressed }) => [styles.addNavItem, (storiesHome || storyCompleted) && styles.addNavDisabled, pressed && styles.addNavPressed]}>
          <View style={styles.addNavCircle}><Plus size={25} color="#FFFFFF" strokeWidth={2.8} /></View>
          <AppText style={styles.addNavLabel}>خرج جدید</AppText>
        </Pressable>
        <Pressable accessibilityRole="tab" accessibilityState={{ selected: !storiesHome && tab === 'settlement' }} onPress={() => { setStoriesHome(false); setTab('settlement'); }} style={styles.navItem}>
          <View style={[styles.navIconWrap, tab === 'settlement' && styles.navIconWrapActive]}><HandCoins size={22} color={tab === 'settlement' ? C.purpleDark : C.faint} /></View>
          <AppText style={[styles.navLabel, tab === 'settlement' && styles.navLabelActive]}>تسویه</AppText>
        </Pressable>
        <Pressable accessibilityRole="tab" accessibilityState={{ selected: !storiesHome && tab === 'account' }} onPress={() => { setStoriesHome(false); setTab('account'); void loadAccount(); }} style={styles.navItem}>
          <View style={[styles.navIconWrap, tab === 'account' && styles.navIconWrapActive]}><UserRound size={21} color={tab === 'account' ? C.purpleDark : C.faint} /></View>
          <AppText style={[styles.navLabel, tab === 'account' && styles.navLabelActive]}>حساب من</AppText>
        </Pressable>
      </View>}

      <Modal visible={storySwitcher} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setStorySwitcher(false)}>
        {storySwitcher && (
        <View style={[styles.centeredBackdrop, { paddingBottom: 22 + bottomInset }]}>
          <View style={styles.storySwitcherCard} accessibilityViewIsModal>
            <View style={styles.switcherHeader}>
              <Pressable accessibilityRole="button" accessibilityLabel="بستن" style={styles.sheetClose} onPress={() => setStorySwitcher(false)}><X size={20} color={C.ink} /></Pressable>
              <View style={styles.switcherHeaderCopy}><AppText style={styles.dialogTitle}>ماجراهای من</AppText><AppText style={styles.dialogTextCompact}>برای دیدن حساب‌ها، یک ماجرا را انتخاب کن.</AppText></View>
            </View>
            <ScrollView style={styles.storyList} contentContainerStyle={styles.storyListContent} showsVerticalScrollIndicator={false}>
              {stories.map((story) => {
                const template = STORY_TEMPLATES.find((item) => item.id === story.template) ?? STORY_TEMPLATES[4];
                const active = story.id === storyId;
                const storyTotal = story.expenses.reduce((sum, expense) => sum + expense.amount, 0);
                const peopleCount = story.members.reduce((sum, member) => sum + Math.max(1, member.shareUnits ?? 1), 0);
                return (
                  <Pressable key={story.id} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => switchStory(story)} style={[styles.storyListItem, active && styles.storyListItemActive]}>
                    <View style={styles.storyListEmoji}><AppText style={styles.storyTemplateEmoji}>{template.emoji}</AppText></View>
                    <View style={styles.storyListCopy}><View style={styles.storyListNameRow}>{active && <View style={styles.activeStoryBadge}><AppText style={styles.activeStoryBadgeText}>فعال</AppText></View>}<AppText style={styles.storyListName}>{story.name}</AppText></View><AppText style={styles.storyListMeta}>{faNumber.format(peopleCount)} نفر · {faNumber.format(story.expenses.length)} خرج · {formatMoney(storyTotal)}</AppText></View>
                    <ChevronLeft size={19} color={active ? C.purpleDark : C.faint} />
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable accessibilityRole="button" onPress={openNewStory} style={styles.newStoryFromSwitcher}><Plus size={20} color="#FFFFFF" /><AppText style={styles.newStoryFromSwitcherText}>ساخت ماجرای جدید</AppText></Pressable>
          </View>
        </View>
        )}
      </Modal>

      <Modal visible={notificationsModal} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setNotificationsModal(false)}>
        {notificationsModal && (
        <View style={[styles.centeredBackdrop, { paddingBottom: 22 + bottomInset }]}>
          <View style={styles.notificationsCard} accessibilityViewIsModal>
            <View style={styles.switcherHeader}>
              <Pressable accessibilityRole="button" accessibilityLabel="بستن اعلان‌ها" style={styles.sheetClose} onPress={() => setNotificationsModal(false)}><X size={20} color={C.ink} /></Pressable>
              <View style={styles.switcherHeaderCopy}><AppText style={styles.dialogTitle}>طلب‌ها و بدهی‌ها</AppText><AppText style={styles.dialogTextCompact}>در همهٔ ماجراهای تو</AppText></View>
              <View style={styles.notificationHeaderIcon}><Bell size={21} color={C.purpleDark} /></View>
            </View>
            <ScrollView style={styles.notificationsList} contentContainerStyle={styles.notificationsListContent} showsVerticalScrollIndicator={false}>
              {notificationItems.length ? notificationItems.map((item) => (
                <Pressable key={item.id} accessibilityRole="button" onPress={() => openNotification(item)} style={styles.notificationItem}>
                  <View style={[styles.notificationTypeIcon, item.type === 'credit' ? styles.notificationCreditIcon : styles.notificationDebtIcon]}><ArrowLeft size={18} color={item.type === 'credit' ? C.mintDark : C.debt} /></View>
                  <View style={styles.notificationItemCopy}>
                    <View style={styles.notificationItemTitleRow}><View style={[styles.notificationTypeBadge, item.type === 'credit' ? styles.notificationCreditBadge : styles.notificationDebtBadge]}><AppText style={[styles.notificationTypeText, { color: item.type === 'credit' ? C.mintDark : C.debt }]}>{item.type === 'credit' ? 'طلب' : 'بدهی'}</AppText></View><AppText style={styles.notificationItemTitle}>{item.type === 'credit' ? `${item.personName} باید به تو پرداخت کند` : `تو باید به ${item.personName} پرداخت کنی`}</AppText></View>
                    <AppText style={styles.notificationItemAmount}>{formatMoney(item.amount)}</AppText>
                    <AppText style={styles.notificationItemStory}>بابت ماجرای «{item.story.name}»</AppText>
                  </View>
                  <ChevronLeft size={18} color={C.faint} />
                </Pressable>
              )) : (
                <View style={styles.notificationsEmpty}><Image source={require('./assets/dong-mascot-optimized.png')} style={styles.notificationsEmptyMascot} resizeMode="contain" /><AppText style={styles.emptyTitle}>حسابت با همه صاف است</AppText><AppText style={styles.emptyText}>نه به کسی بدهکاری، نه از کسی طلب داری.</AppText></View>
              )}
            </ScrollView>
          </View>
        </View>
        )}
      </Modal>

      <Modal visible={expenseDetailsModal} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setExpenseDetailsModal(false)}>
        {expenseDetailsModal && (
        <View style={[styles.centeredBackdrop, { paddingBottom: 22 + bottomInset }]}>
          <View style={styles.expenseDetailsCard} accessibilityViewIsModal>
            <View style={styles.switcherHeader}>
              <Pressable accessibilityRole="button" accessibilityLabel="بستن جزئیات خرج" style={styles.sheetClose} onPress={() => setExpenseDetailsModal(false)}><X size={20} color={C.ink} /></Pressable>
              <View style={styles.switcherHeaderCopy}><AppText style={styles.dialogTitle}>{selectedExpense?.title ?? 'جزئیات خرج'}</AppText><AppText style={styles.dialogTextCompact}>{selectedExpense ? `${memberById(selectedExpense.payerId)?.name ?? ''} پرداخت کرد · ${selectedExpense.createdAt}` : ''}</AppText></View>
              <CategoryBadge category={selectedExpense?.category} size={45} />
            </View>
            {selectedExpense && <>
              <View style={styles.expenseDetailsTotal}><AppText style={styles.expenseDetailsTotalLabel}>کل این خرج</AppText><AppText style={styles.expenseDetailsTotalValue}>{formatMoney(selectedExpense.amount)}</AppText></View>
              <AppText style={styles.expenseDetailsSectionTitle}>سهم هر نفر</AppText>
              <ScrollView style={styles.expenseAllocationsList} contentContainerStyle={styles.expenseAllocationsContent}>
                {selectedExpense.people?.length ? selectedExpense.people.map(p=><View key={p.id} style={styles.expenseAllocationRow}>
                  <AppText style={styles.expenseAllocationCopy}>{expensePeople.find(x=>x.id===p.id)?.name ?? 'عضو قبلی'}{p.item?' · '+p.item:''}</AppText>
                  <AppText style={styles.expenseAllocationAmount}>{formatMoney(p.amount)}</AppText>
                </View>) : (selectedExpense.allocations ?? []).map((allocation) => {
                  const member = memberById(allocation.memberId);
                  return <View key={allocation.memberId} style={styles.expenseAllocationRow}><Avatar member={member} size={39} /><View style={styles.expenseAllocationCopy}><AppText style={styles.expenseAllocationName}>{member?.isMe ? 'من' : member?.name}</AppText>{allocation.label && <AppText style={styles.expenseAllocationLabel}>{allocation.label}</AppText>}</View><AppText style={styles.expenseAllocationAmount}>{formatMoney(allocation.amount)}</AppText></View>;
                })}
              </ScrollView>
              <View style={styles.expenseAuthorRow}>
                <View style={styles.expenseAuthorIcon}><UserRound size={15} color={C.purpleDark} /></View>
                <AppText style={styles.expenseAuthorText}>{selectedExpense.createdById
                  ? `ثبت‌شده توسط ${expenseAuthorName(selectedExpense)}`
                  : 'معلوم نیست این خرج را چه کسی ثبت کرده'}</AppText>
              </View>
              {!storyCompleted && <Pressable accessibilityRole="button" style={styles.inlineAction} onPress={()=>openExpenseEditor(selectedExpense,true)}><AppText style={styles.actionText}>ثبت یک خرج مشابه</AppText></Pressable>}
              {canEditExpense(selectedExpense) ? (
                <View style={styles.expenseOwnerActions}>
                  <Pressable accessibilityRole="button" disabled={cloudBusy} style={[styles.expenseDeleteButton, cloudBusy && styles.saveButtonDisabled]} onPress={() => setDeleteExpenseTarget(selectedExpense)}><Trash2 size={17} color={C.debt} /><AppText style={styles.expenseDeleteText}>حذف</AppText></Pressable>
                  <Pressable accessibilityRole="button" disabled={cloudBusy} style={[styles.expenseEditButton, cloudBusy && styles.saveButtonDisabled]} onPress={() => openExpenseEditor(selectedExpense)}><Pencil size={17} color="#FFFFFF" /><AppText style={styles.expenseEditText}>ویرایش</AppText></Pressable>
                </View>
              ) : selectedExpense.createdById ? (
                <AppText style={styles.expenseOwnerHint}>فقط {expenseAuthorName(selectedExpense)} می‌تواند این خرج را ویرایش یا حذف کند.</AppText>
              ) : null}
              <Pressable accessibilityRole="button" style={styles.expenseDetailsCloseButton} onPress={() => setExpenseDetailsModal(false)}><AppText style={styles.expenseDetailsCloseText}>بستن</AppText></Pressable>
            </>}
          </View>
        </View>
        )}
      </Modal>

      <Modal visible={storyModal} animationType={reduceMotion?"none":"slide"} transparent onRequestClose={() => setStoryModal(false)}>
        {storyModal && (
        <View style={[styles.modalBackdrop, { paddingBottom: bottomInset }]}>
          <View style={[styles.storySheet, { height: sheetHeight }]} accessibilityViewIsModal>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Pressable accessibilityRole="button" accessibilityLabel="بستن" style={styles.sheetClose} onPress={() => setStoryModal(false)}><X size={21} color={C.ink} /></Pressable>
              <View style={styles.sheetHeaderCopy}><AppText style={styles.sheetTitle}>ماجرای جدید</AppText><AppText style={styles.sheetSubtitle}>{storyStep === 1 ? 'مرحله ۱ از ۲ · موضوع دونگ‌هات' : 'مرحله ۲ از ۲ · چه کسانی هستند'}</AppText></View>
              <View style={styles.sheetSpark}><Sparkles size={20} color={C.purpleDark} /></View>
            </View>
            <ScrollView
              style={styles.sheetScroll}
              contentContainerStyle={styles.storyForm}
              keyboardShouldPersistTaps="handled"
             
              showsVerticalScrollIndicator={false}
            >
              {renderStorySheetBody()}
            </ScrollView>
          </View>
        </View>
        )}
      </Modal>

      {renderFamilyInfoModal()}

      <Modal visible={finishModal} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setFinishModal(false)}>
        {finishModal && (
        <View style={[styles.centeredBackdrop, { paddingBottom: 22 + bottomInset }]}>
          <View style={styles.finishDialog} accessibilityViewIsModal>
            <View style={styles.finishDialogIcon}><Check size={29} color={C.mintDark} /></View>
            <AppText style={styles.dialogTitle}>ماجرا تموم شد؟</AppText>
            <AppText style={styles.finishDialogText}>بعد از اتمام، «{storyName}» به بخش ماجراهای تمام‌شده می‌رود و خرج جدیدی به آن اضافه نمی‌شود.</AppText>
            <View style={styles.finishSummaryRow}>
              <View style={styles.finishSummaryItem}><AppText style={styles.finishSummaryLabel}>کل خرج</AppText><AppText style={styles.finishSummaryValue}>{formatMoney(total)}</AppText></View>
              <View style={styles.finishSummaryDivider} />
              <View style={styles.finishSummaryItem}><AppText style={styles.finishSummaryLabel}>پرداخت مانده</AppText><AppText style={styles.finishSummaryValue}>{faNumber.format(transfers.length)} پرداخت</AppText></View>
            </View>
            {transfers.length > 0 && <View style={styles.finishWarning}><AppText style={styles.finishWarningText}>هنوز چند تا پرداخت مانده. نگران نباش، بعداً هم از صفحه تسویه می‌بینی‌شان.</AppText></View>}
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" style={styles.dialogCancel} onPress={() => setFinishModal(false)}><AppText style={styles.dialogCancelText}>فعلاً نه</AppText></Pressable>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: cloudBusy }} disabled={cloudBusy} style={[styles.finishConfirmButton, cloudBusy && styles.saveButtonDisabled]} onPress={finishStory}><ButtonBusy busy={cloudBusy}><Check size={18} color="#FFFFFF" /></ButtonBusy><AppText style={styles.dialogAddText}>{cloudBusy ? 'در حال بستن…' : 'بله، تمامش کن'}</AppText></Pressable>
            </View>
          </View>
        </View>
        )}
      </Modal>

      <Modal visible={deleteStoryModal} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setDeleteStoryModal(false)}>
        {deleteStoryModal && (
        <View style={[styles.centeredBackdrop, { paddingBottom: 22 + bottomInset }]}>
          <View style={styles.finishDialog} accessibilityViewIsModal>
            <View style={styles.deleteDialogIcon}><AlertTriangle size={29} color={C.debt} /></View>
            <AppText style={styles.dialogTitle}>این ماجرا حذف شود؟</AppText>
            <AppText style={styles.finishDialogText}>با حذف «{storyName}»، همه اعضا، خرج‌ها و تسویه‌های آن برای همیشه پاک می‌شوند و قابل بازیابی نیستند.</AppText>
            <View style={styles.deleteWarning}><AppText style={styles.deleteWarningText}>این عملیات برگشت‌پذیر نیست.</AppText></View>
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" style={styles.dialogCancel} onPress={() => setDeleteStoryModal(false)}><AppText style={styles.dialogCancelText}>انصراف</AppText></Pressable>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: cloudBusy }} disabled={cloudBusy} style={[styles.deleteConfirmButton, cloudBusy && styles.saveButtonDisabled]} onPress={deleteStory}><ButtonBusy busy={cloudBusy}><Trash2 size={18} color="#FFFFFF" /></ButtonBusy><AppText style={styles.dialogAddText}>{cloudBusy ? 'در حال حذف…' : 'بله، حذف کن'}</AppText></Pressable>
            </View>
          </View>
        </View>
        )}
      </Modal>

      <Modal visible={Boolean(deleteExpenseTarget)} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setDeleteExpenseTarget(null)}>
        {deleteExpenseTarget && (
        <View style={[styles.centeredBackdrop, { paddingBottom: 22 + bottomInset }]}>
          <View style={styles.finishDialog} accessibilityViewIsModal>
            <View style={styles.deleteDialogIcon}><AlertTriangle size={29} color={C.debt} /></View>
            <AppText style={styles.dialogTitle}>این خرج حذف شود؟</AppText>
            <AppText style={styles.finishDialogText}>
              {deleteExpenseTarget
                ? `«${deleteExpenseTarget.title}» به مبلغ ${formatMoney(deleteExpenseTarget.amount)} حذف می‌شود و دونگ همه اعضا دوباره محاسبه خواهد شد.`
                : ''}
            </AppText>
            <View style={styles.deleteWarning}><AppText style={styles.deleteWarningText}>این عملیات برگشت‌پذیر نیست.</AppText></View>
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" style={styles.dialogCancel} onPress={() => setDeleteExpenseTarget(null)}><AppText style={styles.dialogCancelText}>انصراف</AppText></Pressable>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: cloudBusy }} disabled={cloudBusy} style={[styles.deleteConfirmButton, cloudBusy && styles.saveButtonDisabled]} onPress={() => { if (deleteExpenseTarget) void deleteExpense(deleteExpenseTarget); }}><ButtonBusy busy={cloudBusy}><Trash2 size={18} color="#FFFFFF" /></ButtonBusy><AppText style={styles.dialogAddText}>{cloudBusy ? 'در حال حذف…' : 'بله، حذف کن'}</AppText></Pressable>
            </View>
          </View>
        </View>
        )}
      </Modal>

      <Modal visible={Boolean(deleteMemberTarget)} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setDeleteMemberTarget(null)}>
        {deleteMemberTarget && (
        <View style={[styles.centeredBackdrop, { paddingBottom: 22 + bottomInset }]}>
          <View style={styles.finishDialog} accessibilityViewIsModal>
            <View style={styles.deleteDialogIcon}><Trash2 size={27} color={C.debt} /></View>
            <AppText style={styles.dialogTitle}>«{deleteMemberTarget?.name}» حذف شود؟</AppText>
            <AppText style={styles.finishDialogText}>از ماجرا بیرون می‌رود و توی خرج‌های بعدی حساب نمی‌شود. اگر توی خرجی باشد، اپ اجازه نمی‌دهد حذفش کنی.</AppText>
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" style={styles.dialogCancel} onPress={() => setDeleteMemberTarget(null)}><AppText style={styles.dialogCancelText}>انصراف</AppText></Pressable>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: cloudBusy }} disabled={cloudBusy} style={[styles.deleteConfirmButton, cloudBusy && styles.saveButtonDisabled]} onPress={() => { if (deleteMemberTarget) void removeGuestMember(deleteMemberTarget); }}><ButtonBusy busy={cloudBusy}><Trash2 size={18} color="#FFFFFF" /></ButtonBusy><AppText style={styles.dialogAddText}>{cloudBusy ? 'در حال حذف…' : 'بله، حذف کن'}</AppText></Pressable>
            </View>
          </View>
        </View>
        )}
      </Modal>

      <Modal visible={signOutModal} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setSignOutModal(false)}>
        {signOutModal && (
        <View style={[styles.centeredBackdrop, { paddingBottom: 22 + bottomInset }]}>
          <View style={styles.finishDialog} accessibilityViewIsModal>
            <View style={styles.deleteDialogIcon}><AlertTriangle size={29} color={C.debt} /></View>
            <AppText style={styles.dialogTitle}>از حساب خارج شوی؟</AppText>
            <AppText style={styles.finishDialogText}>{accountPhone
              ? `بعداً با شماره ${accountPhone} دوباره وارد شو تا همه ماجراها و خرج‌هایت برگردند.`
              : 'چون شماره موبایل نداده‌ای، دیگر هیچ راهی برای برگشتن به این حساب نیست.'}</AppText>
            {!accountPhone && <View style={styles.deleteWarning}><AppText style={styles.deleteWarningText}>همه ماجراها، خرج‌ها و تسویه‌هایت پاک می‌شوند و دیگر برنمی‌گردند.</AppText></View>}
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" style={styles.dialogCancel} onPress={() => setSignOutModal(false)}><AppText style={styles.dialogCancelText}>{accountPhone ? 'انصراف' : 'می‌مانم'}</AppText></Pressable>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: cloudBusy }} disabled={cloudBusy} style={[styles.deleteConfirmButton, cloudBusy && styles.saveButtonDisabled]} onPress={() => void signOut()}><ButtonBusy busy={cloudBusy}><LogOut size={18} color="#FFFFFF" /></ButtonBusy><AppText style={styles.dialogAddText}>{cloudBusy ? 'در حال خروج…' : 'بله، خارج شو'}</AppText></Pressable>
            </View>
          </View>
        </View>
        )}
      </Modal>

      <Modal visible={Boolean(pendingTransfer)} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setPendingTransfer(null)}>
        {pendingTransfer && (
        <View style={[styles.centeredBackdrop, { paddingBottom: 22 + bottomInset }]}>
          <View style={styles.finishDialog} accessibilityViewIsModal>
            <View style={styles.finishDialogIcon}><HandCoins size={28} color={C.mintDark} /></View>
            <AppText style={styles.dialogTitle}>{pendingTransfer.reverses?'این ثبت اصلاح بشه؟':'این پرداخت انجام شد؟'}</AppText>
            <AppText style={styles.finishDialogText}>
              {pendingTransfer.reverses ? `یک سند معکوس برای ${formatMoney(pendingTransfer.amount)} ثبت می‌شه و اصل پرداخت در تاریخچه می‌مونه. پولی جابه‌جا نمی‌شه.` : pendingTransfer
                ? `ثبت می‌شود که «${memberById(pendingTransfer.fromId)?.name ?? ''}» مبلغ ${formatMoney(pendingTransfer.amount)} را به «${memberById(pendingTransfer.toId)?.name ?? ''}» پرداخت کرده و مانده‌حساب همه اعضا به‌روز می‌شود.`
                : ''}
            </AppText>
            <View style={styles.deleteWarning}><AppText style={styles.deleteWarningText}>اعضای گروه این ثبت را می‌بینند. دنگودونگ پولی منتقل نمی‌کند.</AppText></View>
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" style={styles.dialogCancel} onPress={() => setPendingTransfer(null)}><AppText style={styles.dialogCancelText}>انصراف</AppText></Pressable>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: cloudBusy }} disabled={cloudBusy} style={[styles.finishConfirmButton, cloudBusy && styles.saveButtonDisabled]} onPress={() => { if (pendingTransfer) void markTransferPaid(pendingTransfer); }}><ButtonBusy busy={cloudBusy}><Check size={18} color="#FFFFFF" /></ButtonBusy><AppText style={styles.dialogAddText}>{cloudBusy ? 'در حال ثبت…' : 'بله، ثبت کن'}</AppText></Pressable>
            </View>
          </View>
        </View>
        )}
      </Modal>

      <Modal visible={editMemberModal} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setEditMemberModal(false)}>
        {editMemberModal && (
        <ScrollView style={styles.centeredScroll} contentContainerStyle={[styles.centeredBackdropContent, { paddingBottom: 22 + bottomInset }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.dialog} accessibilityViewIsModal>
            <View style={styles.dialogIcon}><Pencil size={24} color={C.purpleDark} /></View>
            <AppText style={styles.dialogTitle}>ویرایش این نفر</AppText>
            <AppText style={styles.dialogText}>{editingMember?.kind === 'guest' ? 'اسم و تعداد نفراتش را می‌توانی عوض کنی.' : 'اسمش را خودش توی حسابش گذاشته و تو نمی‌توانی عوضش کنی.'}</AppText>
            <TextInput editable={editingMember?.kind === 'guest'} style={[styles.formInput, editingMember?.kind !== 'guest' && styles.readonlyInput]} value={editMemberName} onChangeText={setEditMemberName} placeholder="اسم این نفر" placeholderTextColor={C.faint} textAlign="right" />
            {/* Same shape as step two of creating a story: names, not a count.
                A card with nobody under it simply has an empty list. */}
            <View style={styles.editFamilySection}>
              <AppText style={styles.formLabelNoMargin}>چه کسانی دونگشان را {editingMember?.isMe ? 'تو می‌دهی' : 'او می‌دهد'}؟</AppText>
              <AppText style={styles.formHelper}>اگر کسی با او حساب نمی‌کند، اینجا را خالی بگذار.</AppText>
              <View style={styles.subList}>
                {editHouseholdNameInputs.map((value, index) => (
                  <View key={index} style={styles.subRow}>
                    <TextInput
                      value={value}
                      onChangeText={(text) => setEditHouseholdNameInputs((current) => current.map((item, itemIndex) => (itemIndex === index ? text : item)))}
                      style={styles.subNameInput}
                      placeholder="اسم عضو خانواده"
                      placeholderTextColor={C.faint}
                      textAlign="right"
                    />
                    <Pressable accessibilityRole="button" accessibilityLabel="حذف عضو خانواده" onPress={() => { setEditHouseholdNameInputs((current) => current.filter((_, itemIndex) => itemIndex !== index)); setEditMemberUnits((current) => String(Math.max(1, Number(current || 1) - 1))); }} style={styles.subRemove}>
                      <X size={13} color={C.debt} />
                    </Pressable>
                  </View>
                ))}
                <Pressable accessibilityRole="button" onPress={() => { setEditHouseholdNameInputs((current) => [...current, '']); setEditMemberUnits((current) => String(Math.min(12, Number(current || 1) + 1))); }} style={styles.addSubButton}>
                  <Plus size={14} color={C.purpleDark} />
                  <AppText style={styles.addSubText}>افزودن عضو خانواده</AppText>
                </Pressable>
              </View>
            </View>
            {editingMember?.kind === 'guest' && canManageGuests && (
              <Pressable accessibilityRole="button" onPress={() => { if (editingMember) setDeleteMemberTarget(editingMember); }} style={styles.removeMemberButton}>
                <Trash2 size={16} color={C.debt} />
                <AppText style={styles.removeMemberText}>حذف این نفر از ماجرا</AppText>
              </Pressable>
            )}
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" style={styles.dialogCancel} onPress={() => setEditMemberModal(false)}><AppText style={styles.dialogCancelText}>انصراف</AppText></Pressable>
              <Pressable accessibilityRole="button" disabled={cloudBusy || !editMemberUnits || editHouseholdNameInputs.some((name) => name.trim().length < 2) || (editingMember?.kind === 'guest' && editMemberName.trim().length < 2)} style={[styles.dialogAdd, (cloudBusy || !editMemberUnits || editHouseholdNameInputs.some((name) => name.trim().length < 2) || (editingMember?.kind === 'guest' && editMemberName.trim().length < 2)) && styles.saveButtonDisabled]} onPress={saveMemberEdit}><ButtonBusy busy={cloudBusy}><Check size={18} color="#FFFFFF" /></ButtonBusy><AppText style={styles.dialogAddText}>{cloudBusy ? 'در حال ذخیره…' : 'ذخیره تغییرات'}</AppText></Pressable>
            </View>
          </View>
        </ScrollView>
        )}
      </Modal>

      <Modal visible={expenseModal} animationType={reduceMotion?"none":"slide"} transparent onRequestClose={() => { setExpenseModal(false); setEditingExpense(null); }}>
        {expenseModal && (
        <View style={[styles.modalBackdrop, { paddingBottom: bottomInset }]}>
          <View style={[styles.sheet, { height: sheetHeight }]} accessibilityViewIsModal>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Pressable accessibilityRole="button" accessibilityLabel="بستن" style={styles.sheetClose} onPress={() => { setExpenseModal(false); setEditingExpense(null); }}><X size={21} color={C.ink} /></Pressable>
              <View style={styles.sheetHeaderCopy}><AppText style={styles.sheetTitle}>{editingExpense ? 'ویرایش خرج' : 'خرج جدید'}</AppText><AppText style={styles.sheetSubtitle}>{editingExpense ? 'تغییرات روی دونگ همه اثر می‌گذارد' : 'مبلغی که پرداخت شد را وارد کن'}</AppText></View>
              <View style={styles.sheetSpark}><Sparkles size={20} color={C.purpleDark} /></View>
            </View>

            <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetScrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.amountPanel}>
                <AppText style={styles.amountLabel}>چقدر پرداخت شد؟</AppText>
                <View style={styles.amountInputRow}>
                  <AppText style={styles.amountUnit}>تومان</AppText>
                  <TextInput
                    accessibilityLabel="مبلغ خرج به تومان"
                    style={[styles.amountInput, {fontSize:amount.length>9?18:compact?23:30}]}
                    value={amount ? faNumber.format(Number(amount)) : ''}
                    onChangeText={(value) => setAmount(normalizeDigits(value).replace(/^0+/, '').slice(0, MAX_AMOUNT_DIGITS))}
                    placeholder="۰"
                    placeholderTextColor="#B9B1C1"
                    keyboardType="number-pad"
                    textAlign="right"
                    autoFocus
                  />
                </View>
                {numericAmount > 0 && <AppText style={styles.amountHint}>{splitMode==='equal' ? `تقسیم بین ${faNumber.format(selectedShareUnits)} نفر` : `جمع سهم‌ها ${formatMoney(enteredShareTotal)}`}</AppText>}
              </View>

              <Pressable accessibilityRole="button" accessibilityState={{expanded:detailsOpen}} style={styles.inlineAction} onPress={()=>setDetailsOpen(v=>!v)}>
                <AppText style={styles.actionText}>{detailsOpen?'بستن جزئیات':`${title || categoryInfo(category).label}  ·  تغییر نام و دسته‌بندی`}</AppText>
              </Pressable>
              {detailsOpen && <>
              <AppText style={styles.formLabel}>خرجِ چی بود؟</AppText>
              <View style={styles.categoryChoices}>
                {CATEGORIES.map((item) => {
                  const Icon = item.Icon;
                  const active = category === item.id;
                  return (
                    <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => chooseCategory(item.id)} style={[styles.categoryChoice, active && styles.categoryChoiceActive]}>
                      <View style={[styles.categoryChoiceIcon, { backgroundColor: item.bg }]}><Icon size={20} color={item.color} /></View>
                      <AppText style={[styles.categoryChoiceLabel, active && styles.categoryChoiceLabelActive]}>{item.label}</AppText>
                      {active && <View style={styles.choiceCheck}><Check size={11} color="#FFFFFF" /></View>}
                    </Pressable>
                  );
                })}
              </View>

              <AppText style={styles.formLabel}>اسم این خرج (دلخواه)</AppText>
              <TextInput style={styles.formInput} value={title} onChangeText={setTitle} placeholder="مثلاً شام کنار دریا" placeholderTextColor={C.faint} textAlign="right" />
              </>}

              <AppText style={styles.formLabel}>چه کسی پرداخت کرد؟</AppText>
              <View style={styles.personChoices}>
                {members.map((member) => {
                  const active = payerId === member.id;
                  return (
                    <Pressable key={member.id} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => setPayerId(member.id)} style={[styles.personChoice, active && styles.personChoiceActive]}>
                      <Avatar member={member} size={35} />
                      <AppText style={[styles.personChoiceName, active && styles.personChoiceNameActive]}>{member.isMe ? 'من' : member.name}</AppText>
                    </Pressable>
                  );
                })}
              </View>


              {splitMode === 'equal' ? (
                <>
                  <View style={styles.splitHeader}><View style={styles.equalBadge}><AppText style={styles.equalBadgeText}>{numericAmount && selectedShareUnits ? (numericAmount%selectedShareUnits ? 'سهم دقیق کنار هر نام' : `نفری ${formatMoney(sharePreview)}`) : 'تقسیم مساوی'}</AppText></View><View style={styles.splitHeaderCopy}><AppText style={styles.formLabelNoMargin}>چه کسانی در این خرج بودند؟</AppText><AppText style={styles.formHelper}>همه از اول تیک خورده‌اند. هر کس نبوده، اسمش را بزن تا برداشته شود.</AppText></View></View>
                  {/* Unticking people is easy to overshoot, so there is a way back. */}
                  {selectedPersonIds.length < expensePeople.length && (
                    <Pressable accessibilityRole="button" onPress={() => setSelectedPersonIds(expensePeople.map((person) => person.id))} style={styles.selectAllButton}>
                      <Check size={14} color={C.purpleDark} />
                      <AppText style={styles.selectAllText}>انتخاب همه ({faNumber.format(expensePeople.length)} نفر)</AppText>
                    </Pressable>
                  )}
                  {/* With no households in the story every account is one person,
                      and wrapping each single name in its own titled card just
                      makes a short list look like a form. */}
                  {members.some((member) => (member.shareUnits ?? 1) > 1) ? (
                    <View style={styles.householdAccountsList}>
                      {members.map((member) => <View key={member.id} style={styles.householdAccountCard}>
                        <View style={styles.householdAccountHead}><Avatar member={member} size={36} /><View style={styles.householdAccountCopy}><AppText style={styles.householdAccountName}>{member.isMe ? (accountName.trim() || 'من') : member.name}</AppText><AppText style={styles.householdAccountHint}>{(member.shareUnits ?? 1) > 1 ? `${faNumber.format(member.shareUnits ?? 1)} نفر در این حساب` : 'یک نفر'}</AppText></View></View>
                        <View style={styles.personNameChips}>{expensePeople.filter((person) => person.memberId === member.id).map((person) => {
                          const active = selectedPersonIds.includes(person.id);
                          return <Pressable key={person.id} accessibilityRole="checkbox" accessibilityState={{ checked: active }} onPress={() => toggleExpensePerson(person.id)} style={[styles.personNameChip, active && styles.personNameChipActive]}><AppText style={[styles.personNameChipText, active && styles.personNameChipTextActive]}>{person.name}{active && numericAmount>0 ? ' · '+faNumber.format(equalAmounts.get(person.id) ?? 0):''}</AppText>{active && <Check size={12} color="#FFFFFF" />}</Pressable>;
                        })}</View>
                      </View>)}
                    </View>
                  ) : (
                    <View style={styles.personNameChips}>{expensePeople.map((person) => {
                      const active = selectedPersonIds.includes(person.id);
                      const member = memberById(person.memberId);
                      return <Pressable key={person.id} accessibilityRole="checkbox" accessibilityState={{ checked: active }} onPress={() => toggleExpensePerson(person.id)} style={[styles.personNameChip, active && styles.personNameChipActive]}><AppText style={[styles.personNameChipText, active && styles.personNameChipTextActive]}>{member?.isMe ? 'من' : person.name}{active && numericAmount>0 ? ' · '+faNumber.format(equalAmounts.get(person.id) ?? 0):''}</AppText>{active && <Check size={12} color="#FFFFFF" />}</Pressable>;
                    })}</View>
                  )}
                </>
              ) : (
                <View style={styles.shareList}>
                  {members.map((member) => <View key={member.id} style={styles.householdShareGroup}>
                    <View style={styles.householdAccountHead}><Avatar member={member} size={36} /><View style={styles.householdAccountCopy}><AppText style={styles.householdAccountName}>{member.isMe ? (accountName.trim() || 'من') : member.name}</AppText><AppText style={styles.householdAccountHint}>مبلغ هر فرد را جدا وارد کن</AppText></View></View>
                    {expensePeople.filter((person) => person.memberId === member.id).map((person) => <View key={person.id} style={styles.personShareRow}>
                      <View style={styles.personShareIdentity}><View style={styles.personMiniAvatar}><AppText style={styles.personMiniAvatarText}>{initials(person.name)}</AppText></View><AppText style={styles.personShareName}>{person.name}</AppText></View>
                      <View style={styles.shareFields}>
                        {splitMode === 'itemized' && <TextInput value={itemLabels[person.id] ?? ''} onChangeText={(value) => setItemLabels((current) => ({ ...current, [person.id]: value }))} style={styles.itemLabelInput} placeholder="مثلاً پاستا" placeholderTextColor={C.faint} textAlign="right" />}
                        <View style={styles.shareAmountWrap}><AppText style={styles.shareUnit}>تومان</AppText><TextInput value={shareInputs[person.id] ? faNumber.format(Number(shareInputs[person.id])) : ''} onChangeText={(value) => setShareInputs((current) => ({ ...current, [person.id]: normalizeDigits(value).replace(/^0+/, '').slice(0, MAX_AMOUNT_DIGITS) }))} style={styles.shareAmountInput} placeholder="۰" placeholderTextColor={C.faint} keyboardType="number-pad" textAlign="right" /></View>
                      </View>
                    </View>)}
                  </View>)}
                  {numericAmount > 0 && enteredShareTotal !== numericAmount && (
                    <Pressable accessibilityRole="button" onPress={fillSharesEqually} style={styles.selectAllButton}>
                      <Check size={14} color={C.purpleDark} />
                      <AppText style={styles.selectAllText}>پر کردن مساوی بین {faNumber.format(expensePeople.length)} نفر</AppText>
                    </Pressable>
                  )}
                  <View style={[styles.shareTotal, enteredShareTotal === numericAmount && numericAmount > 0 ? styles.shareTotalValid : styles.shareTotalInvalid]}><AppText style={styles.shareTotalLabel}>جمع سهم‌ها</AppText><AppText style={styles.shareTotalValue}>{formatMoney(enteredShareTotal)} از {formatMoney(numericAmount)}</AppText></View>
                </View>
              )}
              {splitOptionsOpen || splitMode !== 'equal' ? (
                <>
                  <View style={styles.splitHeader}><View><AppText style={styles.formLabelNoMargin}>چطور تقسیم بشه؟</AppText></View></View>
                  <View style={styles.splitModeRow}>
                    {([
                      { id: 'equal', label: 'مساوی' },
                      { id: 'custom', label: 'مبلغ هر نفر جدا' },
                      { id: 'itemized', label: 'سفارش هر نفر' },
                    ] as const).map((mode) => <Pressable key={mode.id} accessibilityRole="radio" accessibilityState={{ selected: splitMode === mode.id }} onPress={() => setSplitMode(mode.id)} style={[styles.splitModeButton, splitMode === mode.id && styles.splitModeButtonActive]}><AppText style={[styles.splitModeText, splitMode === mode.id && styles.splitModeTextActive]}>{mode.label}</AppText></Pressable>)}
                  </View>
                </>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => setSplitOptionsOpen(true)} style={styles.splitDisclosure}>
                  <AppText style={styles.splitDisclosureText}>سهم همه مساوی نیست؟</AppText>
                </Pressable>
              )}
            </ScrollView>

            <View style={styles.sheetFooter}>
              {!isExpenseValid && expenseBlockReason ? (
                <AppText accessibilityLiveRegion="polite" style={styles.footerReason}>{expenseBlockReason}</AppText>
              ) : null}
              <View style={styles.sheetFooterRow}>
              <View style={styles.footerPreview}><AppText style={styles.footerPreviewLabel}>{splitMode === 'equal' ? 'تقسیم بین' : 'جمع سهم‌ها'}</AppText><AppText style={styles.footerPreviewValue}>{splitMode === 'equal' ? `${faNumber.format(selectedShareUnits)} نفر` : formatMoney(enteredShareTotal)}</AppText></View>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: !isExpenseValid || cloudBusy }} disabled={!isExpenseValid || cloudBusy} onPress={addExpense} style={({ pressed }) => [styles.saveButton, (!isExpenseValid || cloudBusy) && styles.saveButtonDisabled, pressed && isExpenseValid && !cloudBusy && styles.pressed]}>
                <ButtonBusy busy={cloudBusy}><Check size={20} color="#FFFFFF" /></ButtonBusy>
                <AppText style={styles.saveButtonText}>{cloudBusy ? 'در حال ثبت…' : editingExpense ? 'ذخیره تغییرات' : 'ثبت خرج'}</AppText>
              </Pressable>
              </View>
            </View>
          </View>
        </View>
        )}
      </Modal>

      <Modal visible={memberModal} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setMemberModal(false)}>
        {memberModal && (
        <ScrollView style={styles.centeredScroll} contentContainerStyle={[styles.centeredBackdropContent, { paddingBottom: 22 + bottomInset }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.dialog} accessibilityViewIsModal>
            <View style={styles.dialogIcon}><Users size={26} color={C.purpleDark} /></View>
            <AppText style={styles.dialogTitle}>یک نفر دیگر</AppText>
            <View style={styles.memberModeTabs}>
              <Pressable disabled={!canManageGuests} onPress={() => setMemberMode('guest')} style={[styles.memberModeTab, memberMode === 'guest' && styles.memberModeTabActive, !canManageGuests && styles.memberModeTabDisabled]}><AppText style={memberMode === 'guest' ? styles.memberModeTabTextActive : styles.memberModeTabText}>خودم ثبتش می‌کنم</AppText></Pressable>
              <Pressable onPress={() => setMemberMode('invite')} style={[styles.memberModeTab, memberMode === 'invite' && styles.memberModeTabActive]}><AppText style={memberMode === 'invite' ? styles.memberModeTabTextActive : styles.memberModeTabText}>دعوتش می‌کنم</AppText></Pressable>
            </View>
            {memberMode === 'guest' ? (
              <>
                <AppText style={styles.dialogText}>اگر اپ ندارد، خودت اسمش را ثبت کن. هر وقت خواست، با کد دعوت خودش وارد می‌شود.</AppText>
                <TextInput accessibilityLabel="اسم عضو جدید" style={styles.formInput} value={newMemberName} onChangeText={setNewMemberName} placeholder="مثلاً رضا" placeholderTextColor={C.faint} textAlign="right" autoFocus />
                {newMemberFamilyOpen || Number(newMemberUnits || 1) > 1 ? (
                  <>
                    <View style={styles.memberUnitsField}><View style={styles.memberUnitsFieldCopy}><AppText style={styles.formLabelNoMargin}>روی هم چند نفرند؟</AppText><AppText style={styles.formHelper}>خودش هم جزو تعداد است؛ حداکثر ۱۲ نفر</AppText></View><TextInput accessibilityLabel="تعداد نفرات این حساب" style={styles.memberUnitsInput} value={newMemberUnits ? faNumber.format(Number(newMemberUnits)) : ''} onChangeText={changeNewMemberUnits} placeholder="۲" placeholderTextColor={C.faint} keyboardType="number-pad" textAlign="center" /></View>
                    {Number(newMemberUnits || 1) > 1 && <View style={styles.newMemberFamilySection}><AppText style={styles.formLabelNoMargin}>اسم بقیه</AppText><View style={styles.editFamilyInputsContent}>{newHouseholdNameInputs.map((value, index) => <View key={index} style={styles.familyInputRow}><AppText style={styles.familyInputLabel}>نفر {faNumber.format(index + 2)}</AppText><TextInput value={value} onChangeText={(text) => setNewHouseholdNameInputs((current) => current.map((item, itemIndex) => itemIndex === index ? text : item))} style={styles.familyNameInput} placeholder={`اسم نفر ${faNumber.format(index + 2)}`} placeholderTextColor={C.faint} textAlign="right" /></View>)}</View></View>}
                  </>
                ) : (
                  <Pressable accessibilityRole="button" onPress={() => { setNewMemberFamilyOpen(true); changeNewMemberUnits('2'); setFamilyInfoModal(true); }} style={styles.splitDisclosure}>
                    <AppText style={styles.splitDisclosureText}>با خانواده‌اش می‌آید؟</AppText>
                  </Pressable>
                )}
                <View style={styles.dialogActions}>
                  <Pressable accessibilityRole="button" style={styles.dialogCancel} onPress={() => setMemberModal(false)}><AppText style={styles.dialogCancelText}>انصراف</AppText></Pressable>
                  <Pressable accessibilityRole="button" accessibilityState={{ disabled: newMemberName.trim().length < 2 || !newMemberUnits || newHouseholdNameInputs.some((name) => name.trim().length < 2) || cloudBusy }} style={[styles.dialogAdd, (newMemberName.trim().length < 2 || !newMemberUnits || newHouseholdNameInputs.some((name) => name.trim().length < 2) || cloudBusy) && styles.saveButtonDisabled]} disabled={newMemberName.trim().length < 2 || !newMemberUnits || newHouseholdNameInputs.some((name) => name.trim().length < 2) || cloudBusy} onPress={addMember}><ButtonBusy busy={cloudBusy}><Plus size={18} color="#FFFFFF" /></ButtonBusy><AppText style={styles.dialogAddText}>{cloudBusy ? 'در حال افزودن…' : 'اضافه کن'}</AppText></Pressable>
                </View>
              </>
            ) : (
              <>
                <AppText style={styles.dialogText}>این کد را بفرست برای کسی که دنگودونگ دارد. وارد که شد، خودش می‌آید توی ماجرا.</AppText>
                <View style={styles.inviteCodeCard}><AppText style={styles.inviteCodeLabel}>کد دعوت ماجرا</AppText><AppText selectable style={styles.inviteCodeValue}>{activeStory?.inviteCode ?? '--------'}</AppText></View>
                <View style={styles.inviteActions}>
                  <Pressable accessibilityRole="button" style={styles.inviteSecondaryButton} onPress={copyInviteCode}><Copy size={17} color={C.purpleDark} /><AppText style={styles.inviteSecondaryText}>کپی کد</AppText></Pressable>
                  <Pressable accessibilityRole="button" style={styles.invitePrimaryButton} onPress={shareInviteCode}><UserPlus size={17} color="#FFFFFF" /><AppText style={styles.invitePrimaryText}>ارسال دعوت</AppText></Pressable>
                </View>
                <Pressable accessibilityRole="button" style={styles.inviteCloseButton} onPress={() => setMemberModal(false)}><AppText style={styles.dialogCancelText}>بستن</AppText></Pressable>
              </>
            )}
          </View>
        </ScrollView>
        )}
      </Modal>

      <Modal visible={joinModal} animationType={reduceMotion?"none":"fade"} transparent onRequestClose={() => setJoinModal(false)}>
        {joinModal && (
        <ScrollView style={styles.centeredScroll} contentContainerStyle={[styles.centeredBackdropContent, { paddingBottom: 22 + bottomInset }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.dialog} accessibilityViewIsModal>
            <View style={styles.dialogIcon}><UserPlus size={26} color={C.purpleDark} /></View>
            <AppText style={styles.dialogTitle}>پیوستن به ماجرا</AppText>
            <AppText style={styles.dialogText}>کدی را که سازنده ماجرا برایت فرستاده وارد کن.</AppText>
            <TextInput autoCapitalize="characters" autoCorrect={false} maxLength={8} style={[styles.formInput, styles.joinCodeInput]} value={joinCode} onChangeText={(value) => setJoinCode(value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())} placeholder="کد ۸ کاراکتری" placeholderTextColor={C.faint} textAlign="center" autoFocus />
            {joinFamilyOpen || joinHouseholdNameInputs.length > 0 ? (
              <>
                <View style={styles.memberUnitsField}><View style={styles.memberUnitsFieldCopy}><AppText style={styles.formLabelNoMargin}>روی هم چند نفرید؟</AppText><AppText style={styles.formHelper}>شامل خودت؛ حداکثر ۱۲ نفر</AppText></View><TextInput accessibilityLabel="تعداد نفرات حساب" style={styles.memberUnitsInput} value={joinUnits ? faNumber.format(Number(joinUnits)) : ''} onChangeText={(value) => { const normalized = normalizeDigits(value).replace(/^0+/, '').slice(0, 2); const count = Math.min(12, Math.max(1, Number(normalized || 1))); setJoinUnits(normalized); setJoinHouseholdNameInputs((current) => Array.from({ length: count - 1 }, (_, index) => current[index] ?? '')); }} placeholder="۲" placeholderTextColor={C.faint} keyboardType="number-pad" textAlign="center" /></View>
                {joinHouseholdNameInputs.map((value, index) => <View key={`join-story-${index}`} style={styles.familyInputRow}><AppText style={styles.familyInputLabel}>نفر {faNumber.format(index + 2)}</AppText><TextInput value={value} onChangeText={(text) => setJoinHouseholdNameInputs((current) => current.map((item, itemIndex) => itemIndex === index ? text : item))} style={styles.familyNameInput} placeholder={`اسم نفر ${faNumber.format(index + 2)}`} placeholderTextColor={C.faint} textAlign="right" /></View>)}
              </>
            ) : (
              <Pressable accessibilityRole="button" onPress={() => { setJoinFamilyOpen(true); setJoinUnits('2'); setJoinHouseholdNameInputs(['']); setFamilyInfoModal(true); }} style={styles.splitDisclosure}>
                <AppText style={styles.splitDisclosureText}>با خانواده‌ات می‌آیی؟</AppText>
              </Pressable>
            )}
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" style={styles.dialogCancel} onPress={() => setJoinModal(false)}><AppText style={styles.dialogCancelText}>انصراف</AppText></Pressable>
              <Pressable accessibilityRole="button" disabled={!joinCode.trim() || joinHouseholdNameInputs.some((name) => name.trim().length < 2) || cloudBusy} style={[styles.dialogAdd, (!joinCode.trim() || joinHouseholdNameInputs.some((name) => name.trim().length < 2) || cloudBusy) && styles.saveButtonDisabled]} onPress={joinStory}><ButtonBusy busy={cloudBusy}><UserPlus size={18} color="#FFFFFF" /></ButtonBusy><AppText style={styles.dialogAddText}>{cloudBusy ? 'در حال پیوستن…' : 'پیوستن'}</AppText></Pressable>
            </View>
          </View>
        </ScrollView>
        )}
      </Modal>
    </View>
  );
}

export default function App() {
  // Started at the root rather than inside DongoApp: AuthGate renders the
  // sign-in screens, and a session that only begins after sign-in cannot
  // show how many people never get that far.
  useEffect(() => { startAnalytics(); track('app_opened'); }, []);

  return (
    <SafeAreaProvider>
      <AuthGate>
        <DongoApp />
      </AuthGate>
    </SafeAreaProvider>
  );
}
