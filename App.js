import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, SafeAreaView, Alert, ScrollView, Animated, Easing} from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Import memory engine
import Dashboard from './dashboard';

// Key identifier for local storage memory track
const STORAGE_KEY = '@still_friends_bonds';
const MS_PER_DAY = 1000 * 60 * 60 * 24;

// Central configuration source of truth for the entire app ecosystem
export const FRIENDSHIP_TIERS = {
    inner: {
        id: 'inner',
        label: 'the trusted ones',
        limitDays: 14,
        desc: 'need to meet every 14 days or the clock panics.',
    },
    homies: {
        id: 'homies',
        label: 'the homies',
        limitDays: 30,
        desc: 'standard rhythm. 30-day clock before things get dusty.',
    },
    dayones: {
        id: 'dayones',
        label: 'the day 1s',
        limitDays: 90,
        desc: 'low maintenance. slow-burning 90-day countdown.',
    }
};

const LEGACY_TIER_ALIASES = {
    'super close!': 'inner',
    'the trusted ones': 'inner',
    'the homies!': 'homies',
    'the homies': 'homies',
    'the day 1s!': 'dayones',
    'the day 1s': 'dayones',
};

const startOfLocalDay = (dateInput) => {
    const d = dateInput instanceof Date ? new Date(dateInput.getTime()) : new Date(dateInput);
    if (Number.isNaN(d.getTime())) return startOfLocalDay(new Date());
    d.setHours(0, 0, 0, 0);
    return d;
};

const daysBetweenLocal = (fromDate, toDate = new Date()) => {
    const diff = startOfLocalDay(toDate).getTime() - startOfLocalDay(fromDate).getTime();
    return Math.max(0, Math.round(diff / MS_PER_DAY));
};

const subtractDaysIso = (days, fromDate = new Date()) => {
    const d = startOfLocalDay(fromDate);
    d.setDate(d.getDate() - Math.max(0, Number(days) || 0));
    return d.toISOString();
};

export const findTierConfig = (tierValue) => {
    const normalized = String(tierValue || '').trim().toLowerCase();
    const aliasId = LEGACY_TIER_ALIASES[normalized];
    if (aliasId && FRIENDSHIP_TIERS[aliasId]) {
        return FRIENDSHIP_TIERS[aliasId];
    }
    return Object.values(FRIENDSHIP_TIERS).find(
        t => t.id === normalized || t.label === normalized
    ) || null;
};

const normalizeFriendRecord = (friend, now = new Date()) => {
    const tierConfig = findTierConfig(friend.tier);
    const canonicalTier = tierConfig ? tierConfig.label : (friend.tier || FRIENDSHIP_TIERS.homies.label);
    const lastLinkUpDate = friend.lastLinkUpDate || subtractDaysIso(friend.driftDays ?? 0, now);
    const bondStartDate = friend.bondStartDate || subtractDaysIso(friend.lifetimeDays ?? 1, now);

    return {
        ...friend,
        name: String(friend.name || '').trim().toLowerCase(),
        tier: canonicalTier,
        lastLinkUpDate,
        bondStartDate,
        streak: typeof friend.streak === 'number' ? friend.streak : 1,
    };
};

const getFriendMetrics = (friend, now = new Date()) => {
    const tierConfig = findTierConfig(friend.tier);
    const limitDays = tierConfig ? tierConfig.limitDays : 30;
    const driftDays = friend.lastLinkUpDate
        ? daysBetweenLocal(friend.lastLinkUpDate, now)
        : Math.max(0, Number(friend.driftDays) || 0);
    const lifetimeDays = friend.bondStartDate
        ? Math.max(1, daysBetweenLocal(friend.bondStartDate, now))
        : Math.max(1, Number(friend.lifetimeDays) || 1);
    const isDrifting = driftDays >= limitDays;

    return {
        tierConfig,
        tier: tierConfig ? tierConfig.label : (friend.tier || FRIENDSHIP_TIERS.homies.label),
        driftDays,
        lifetimeDays,
        isDrifting,
        status: isDrifting ? 'drifting...' : 'safe',
    };
};

export default function App() {
    const [isLoading, setIsLoading] = useState(true);
    const [loadingProgress, setLoadingProgress] = useState(0);

    const [currentScreen, setCurrentScreen] = useState('home');
    const [step, setStep] = useState(1);
    const [friendName, setFriendName] = useState('');
    const [selectedTier, setSelectedTier] = useState(null);
    const [historyStyle, setHistoryStyle] = useState(null);
    const [bondDate, setBondDate] = useState(new Date());

    // State starts empty, waiting for memory read loop to complete
    const [friends, setFriends] = useState([]);

    // 1. LIFECYCLE: Load persistent data on cold app bootup sequence
    useEffect(() => {
        const bootSequence = async () => {
            try {
                const now = new Date();
                const storedData = await AsyncStorage.getItem(STORAGE_KEY);
                if (storedData !== null) {
                    // Memory found, parse and migrate legacy records if needed
                    const parsed = JSON.parse(storedData);
                    const normalized = Array.isArray(parsed)
                        ? parsed.map(item => normalizeFriendRecord(item, now))
                        : [];
                    setFriends(normalized);
                    if (JSON.stringify(parsed) !== JSON.stringify(normalized)) {
                        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
                    }
                } else {
                    // First boot ever fallback seed data
                    const seedData = [
                        normalizeFriendRecord({
                            id: '1',
                            name: 'sarah',
                            tier: FRIENDSHIP_TIERS.inner.label,
                            driftDays: 14,
                            status: 'drifting...',
                            lifetimeDays: 864,
                            streak: 12,
                        }, now),
                        normalizeFriendRecord({
                            id: '2',
                            name: 'shaun',
                            tier: FRIENDSHIP_TIERS.homies.label,
                            driftDays: 3,
                            status: 'safe',
                            lifetimeDays: 412,
                            streak: 8,
                        }, now)
                    ];
                    setFriends(seedData);
                    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(seedData));
                }
            } catch (error) {
                console.log('Error reading local memory engine:', error);
            }
        };

        bootSequence();
    }, []);

    // 2. LIFECYCLE: Separate fake splash progress loading simulation clock
    useEffect(() => {
        let currentProgress = 0;
        const intervalTime = 25;

        const loadingInterval = setInterval(() => {
            currentProgress += 1.5;

            if (currentProgress >= 100) {
                setLoadingProgress(100);
                clearInterval(loadingInterval);

                setTimeout(() => {
                    setIsLoading(false);
                }, 300);
            } else {
                setLoadingProgress(currentProgress);
            }
        }, intervalTime);

        return () => clearInterval(loadingInterval);
    }, []);

    // Helper Engine: Commits dynamic state changes straight to phone flash storage automatically
    const persistToStorage = async (updatedFriendsList) => {
        try {
            setFriends(updatedFriendsList);
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedFriendsList));
        } catch (error) {
            console.log('Error writing down to local storage disk:', error);
        }
    };

    // 2. DECLARE THE ANIMATION DATA POINTER
    const floatAnim = useRef(new Animated.Value(0)).current;
    const [navLayoutWidth, setNavLayoutWidth] = useState(0);
    const navTabAnim = useRef(new Animated.Value(0)).current;

    // 3. START THE INFINITE FLOATING LOOP ON BOOT
    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                // 1. Smoothly drift up from center
                Animated.timing(floatAnim, {
                    toValue: -6,
                    duration: 2500,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
                // 2. Smoothly pass back down through center all the way to the bottom
                Animated.timing(floatAnim, {
                    toValue: 6,
                    duration: 5000, // double duration because it's traveling twice the distance (-6 to +6)
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
                // 3. Smoothly return back to the exact center (0) so the loop resets perfectly
                Animated.timing(floatAnim, {
                    toValue: 0,
                    duration: 2500,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }, [floatAnim]);

    // Trigger the slide every time currentScreen changes
    useEffect(() => {
        let targetValue = 0; // 'home'
        if (currentScreen === 'dashboard') targetValue = 1;
        if (currentScreen === 'profile') targetValue = 2;

        Animated.timing(navTabAnim, {
            toValue: targetValue,
            duration: 250, // fast, snappy editorial glide
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true, // handles translations smoothly
        }).start();
    }, [currentScreen]);

    const handleNextStep1 = () => {
        if (!friendName.trim()) {
            Alert.alert("hold up", "who are you accidentally ghosting right now? drop a name.");
            return;
        }
        setStep(2);
    };

    const onAndroidDateChange = (event, selectedDate) => {
        if (event.type === 'set' && selectedDate) {
            setBondDate(selectedDate);
            setHistoryStyle('backdate');
        }
    };

    const launchAndroidCalendar = () => {
        DateTimePickerAndroid.open({
            value: bondDate,
            onChange: onAndroidDateChange,
            mode: 'date',
            display: 'calendar',
            maximumDate: new Date(),
        });
    };

    const resetOnboardingForm = () => {
        setStep(1);
        setFriendName('');
        setSelectedTier(null);
        setHistoryStyle(null);
        setBondDate(new Date());
    };

    const handleOnboardingBack = () => {
        if (step > 1) {
            setStep(step - 1);
            return;
        }
        resetOnboardingForm();
        setCurrentScreen('dashboard');
    };

    const handleSealPact = () => {
        if (!historyStyle) {
            Alert.alert("wait", "choose when this bond started first.");
            return;
        }

        const now = new Date();
        const tierConfig = FRIENDSHIP_TIERS[selectedTier] || FRIENDSHIP_TIERS.homies;
        const startDate = historyStyle === 'backdate' ? bondDate : now;
        const calculatedDays = historyStyle === 'backdate'
            ? Math.max(1, daysBetweenLocal(startDate, now))
            : 1;

        const newFriend = {
            id: Date.now().toString(),
            name: friendName.trim().toLowerCase(),
            tier: tierConfig.label,
            lastLinkUpDate: now.toISOString(),
            bondStartDate: startOfLocalDay(startDate).toISOString(),
            driftDays: 0,
            status: 'safe',
            lifetimeDays: calculatedDays,
            streak: 1
        };

        // Added storage persistence hook
        persistToStorage([newFriend, ...friends]);

        Alert.alert(
            "🤝 pact sealed!",
            `you've added ${newFriend.name} under ${tierConfig.label}.`,
            [{
                text: "go to dashboard", onPress: () => {
                    resetOnboardingForm();
                    setCurrentScreen('dashboard');
                }
            }]
        );
    };

    const handleRemoveFriend = (friendId, friendName) => {
        Alert.alert(
            "sever bond?",
            `are you sure you want to remove ${friendName} from your tracking feed?`,
            [
                { text: "cancel", style: "cancel" },
                {
                    text: "remove",
                    style: "destructive",
                    onPress: () => {
                        // Added storage persistence hook upon deletion filter
                        const filteredList = friends.filter(f => f.id !== friendId);
                        persistToStorage(filteredList);
                    }
                }
            ]
        );
    };

    const handleResetDrift = (friendId) => {
        const nowIso = new Date().toISOString();
        const modifiedList = friends.map(friend => {
            if (friend.id === friendId) {
                return {
                    ...friend,
                    lastLinkUpDate: nowIso,
                    driftDays: 0,
                    status: 'safe',
                    streak: (friend.streak || 0) + 1
                };
            }
            return friend;
        });

        // Added storage persistence hook upon index reset manipulation
        persistToStorage(modifiedList);
    };

    const renderBottomNav = () => {
        if (currentScreen === 'onboarding') return null;

        const tabWidth = navLayoutWidth / 3;

        const translateX = navTabAnim.interpolate({
            inputRange: [0, 1, 2],
            outputRange: [0, tabWidth, tabWidth * 2], // glides exactly over the respective tab column
        });

        return (
            <View style={styles.navFloatingContainer}>
                <View
                    style={styles.navBar}
                    onLayout={(event) => {
                        // Captures the exact pixel width of the bar on boot
                        setNavLayoutWidth(event.nativeEvent.layout.width);
                    }}
                >
                    {/* ─── THE SLIDING PILL BACKGROUND ─── */}
                    <Animated.View
                        style={[
                            styles.navSlidingIndicator,
                            {
                                width: '33.33%', // covers exactly one tab
                                transform: [{ translateX }]
                            }
                        ]}
                    />

                    {/* Home Tab */}
                    <TouchableOpacity
                        style={styles.navTab}
                        onPress={() => setCurrentScreen('home')}
                    >
                        <Text style={[styles.navTabText, currentScreen === 'home' && styles.activeNavTabText]}>
                            home
                        </Text>
                    </TouchableOpacity>

                    {/* Dashboard Tab */}
                    <TouchableOpacity
                        style={styles.navTab}
                        onPress={() => setCurrentScreen('dashboard')}
                    >
                        <Text style={[styles.navTabText, currentScreen === 'dashboard' && styles.activeNavTabText]}>
                            dashboard
                        </Text>
                    </TouchableOpacity>

                    {/* Profile Tab */}
                    <TouchableOpacity
                        style={styles.navTab}
                        onPress={() => setCurrentScreen('profile')}
                    >
                        <Text style={[styles.navTabText, currentScreen === 'profile' && styles.activeNavTabText]}>
                            profile
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    if (isLoading) {
        return (
            <SafeAreaView style={styles.splashContainer}>
                <View style={styles.splashContentBlock}>
                    <Text style={styles.splashTitleText}>still friends?</Text>
                    <View style={styles.progressTrackBar}>
                        <View style={[styles.progressFillLine, { width: `${loadingProgress}%` }]} />
                    </View>
                </View>
            </SafeAreaView>
        );
    }

    const now = new Date();
    const friendsWithMetrics = (friends || []).map(friend => ({
        ...friend,
        ...getFriendMetrics(friend, now),
    }));

    if (currentScreen === 'dashboard') {
        return (
            // Changed from View to SafeAreaView to lock the top notch spacing
            <SafeAreaView style={{ flex: 1, backgroundColor: '#fbf9f5' }}>
                <Dashboard
                    friendsData={friendsWithMetrics}
                    friendshipTiers={FRIENDSHIP_TIERS}
                    onAddFriendPress={() => {
                        resetOnboardingForm();
                        setCurrentScreen('onboarding');
                    }}
                    onRemoveFriend={handleRemoveFriend}
                    onResetDrift={handleResetDrift}
                />

                {/* RENDER NAKED: Perfectly mirrors your Home screen hierarchy now */}
                {renderBottomNav()}
            </SafeAreaView>
        );
    }

    const totalBonds = friendsWithMetrics.length;
    const breakingStreaks = friendsWithMetrics.filter(f => f.isDrifting).length;

    if (currentScreen === 'home') {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.headerContainer}>
                    <Text style={styles.appTitle}>still friends?</Text>
                </View>
                <View style={styles.centerContentWrapper}>

                    {/* ─── UPGRADED FLOATING CLOUD BOX ─── */}
                    <Animated.View
                        style={[
                            styles.summaryBox,
                            { transform: [{ translateY: floatAnim }] }
                        ]}
                    >
                        <Text style={styles.summaryLabel}>summary</Text>
                        <Text style={styles.summaryCount}>
                            👥 {totalBonds} {totalBonds === 1 ? 'friendship' : 'friendships'} tracked
                        </Text>
                        {breakingStreaks > 0 ? (
                            <Text style={styles.warningAlertText}>🚨 {breakingStreaks} link-up streaks at risk</Text>
                        ) : (
                            <Text style={styles.safeAlertText}>✨ all bonds are currently holding solid</Text>
                        )}
                    </Animated.View>
                    {/* ─────────────────────────────────── */}

                    <Text style={styles.sectionHeaderTitle}>my friends!!</Text>
                    <ScrollView
                        style={styles.rosterContainer}
                        contentContainerStyle={{ paddingBottom: 110 }}
                        showsVerticalScrollIndicator={false}
                    >
                        {friendsWithMetrics.map(f => {
                            return (
                                <View key={f.id} style={styles.rosterRowItem}>
                                    {/* Left Column: Status Dot & Handle */}
                                    <View style={styles.rosterLeftColumn}>
                                        <View style={[styles.statusDot, f.isDrifting ? styles.dotCooked : styles.dotSafe]} />
                                        <View>
                                            <Text style={styles.rosterNameText}>{f.name.toLowerCase()}</Text>
                                            <Text style={styles.rosterTierText}>{f.tier.toLowerCase()}</Text>
                                        </View>
                                    </View>

                                    {/* Right Column: Streak Tracking Pill */}
                                    <View style={styles.rosterRightColumn}>
                                        <View style={styles.streakPill}>
                                            <Text style={styles.rosterStreakText}>🔥 {f.streak}</Text>
                                        </View>
                                    </View>
                                </View>
                            );
                        })}
                    </ScrollView>
                </View>
                {renderBottomNav()}
            </SafeAreaView>
        );
    }

    if (currentScreen === 'profile') {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.headerContainer}>
                    <Text style={styles.appTitle}>still friends?</Text>
                </View>
                <View style={styles.centerContentWrapper}>
                    <Text style={styles.profilePlaceholderText}>user profile space</Text>
                    <Text style={styles.profileSubPlaceholderText}>standing by for custom metrics configuration.</Text>
                </View>
                {renderBottomNav()}
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollWrapper} keyboardShouldPersistTaps="handled">
                <View style={styles.headerContainer}>
                    <Text style={styles.appTitle}>still friends?</Text>
                    <TouchableOpacity onPress={handleOnboardingBack}>
                        <Text style={styles.backButtonText}>back</Text>
                    </TouchableOpacity>
                </View>

                {step === 1 && (
                    <View style={styles.stepContent}>
                        <Text style={styles.promptText}>who are you accidentally ghosting right now?</Text>
                        <TextInput
                            style={styles.inputField}
                            placeholder="friend's name or handle"
                            placeholderTextColor="#8a8885"
                            value={friendName}
                            onChangeText={setFriendName}
                            autoFocus={true}
                        />
                        <TouchableOpacity style={styles.primaryButton} onPress={handleNextStep1}>
                            <Text style={styles.buttonText}>continue</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {step === 2 && (
                    <View style={styles.stepContent}>
                        <Text style={styles.promptText}>
                            how intertwined are you guys with {friendName || ''}?
                        </Text>

                        {Object.values(FRIENDSHIP_TIERS).map((tier) => {
                            // 1. Double check the tier object exists safely before trying to read strings
                            if (!tier) return null;

                            return (
                                <TouchableOpacity
                                    key={tier.id}
                                    style={[styles.tierCard, selectedTier === tier.id && styles.activeTierCard]}
                                    onPress={() => setSelectedTier(tier.id)}
                                >
                                    {/* 2. Explicitly force string rendering with fallback text guards */}
                                    <Text style={styles.tierTitle}>
                                        {String(tier.label || '').toLowerCase()}
                                    </Text>
                                    <Text style={styles.tierDesc}>
                                        {String(tier.desc || '').toLowerCase()}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}

                        <TouchableOpacity
                            style={[styles.primaryButton, !selectedTier && styles.disabledButton]}
                            onPress={() => selectedTier && setStep(3)}
                            disabled={!selectedTier}
                        >
                            <Text style={styles.buttonText}>confirm tier</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {step === 3 && (
                    <View style={styles.stepContent}>
                        <Text style={styles.promptText}>when did this bond actually start?</Text>

                        <TouchableOpacity
                            style={[styles.choiceTile, historyStyle === 'today' && styles.activeChoiceTile]}
                            onPress={() => setHistoryStyle('today')}
                        >
                            <Text style={styles.choiceTitle}>lock it in from today</Text>
                            <Text style={styles.choiceDesc}>fresh slate. the clock starts ticking now. don't ruin it.</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.choiceTile, historyStyle === 'backdate' && styles.activeChoiceTile]}
                            onPress={() => {
                                setHistoryStyle('backdate');
                                launchAndroidCalendar();
                            }}
                        >
                            <Text style={styles.choiceTitle}>we go way back</Text>
                            <Text style={styles.choiceDesc}>
                                {historyStyle === 'backdate'
                                    ? `selected: ${bondDate.toLocaleDateString()}`
                                    : "backdate our bond down to the exact day."
                                }
                            </Text>
                        </TouchableOpacity>

                        {historyStyle === 'backdate' && (
                            <TouchableOpacity
                                style={styles.calendarTriggerButton}
                                onPress={launchAndroidCalendar}
                            >
                                <Text style={styles.calendarTriggerText}>✏️ change selected date</Text>
                            </TouchableOpacity>
                        )}

                        <TouchableOpacity style={styles.sealButton} onPress={handleSealPact}>
                            <Text style={styles.sealButtonText}>seal the pact</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fbf9f5', paddingHorizontal: 28 },
    scrollWrapper: { paddingBottom: 40, flexGrow: 1, justifyContent: 'center' },
    headerContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 40, marginBottom: 30 },
    appTitle: { fontSize: 22, fontWeight: '900', color: '#111111', letterSpacing: -0.5 },
    backButtonText: { fontSize: 14, color: '#8a8885', fontFamily: 'Courier', fontWeight: 'bold' },
    stepContent: { flex: 1, justifyContent: 'center', width: '100%' },
    centerContentWrapper: { flex: 1, marginTop: 10 },

    summaryBox: {
        backgroundColor: '#fbf9f5', // matches your warm editorial canvas
        borderRadius: 24,            // cloud-like rounding
        padding: 20,
        marginVertical: 16,
        marginBottom: 32,
        borderWidth: 1,
        borderColor: '#eae6df',      // very subtle border so it doesn't look totally sharp

        // iOS Drop Shadow Settings
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.06,         // ultra-subtle cloud depth
        shadowRadius: 16,

        // Android Drop Shadow Settings
        elevation: 5,
    },
    summaryLabel: { fontSize: 11, fontWeight: 'bold', color: '#8a8885', textTransform: 'lowercase', letterSpacing: 0.5, marginBottom: 12, fontFamily: 'Courier' },
    summaryCount: { fontSize: 18, fontWeight: 'bold', color: '#111111', marginBottom: 8 },
    warningAlertText: { fontSize: 14, fontWeight: 'bold', color: '#e53e3e', marginTop: 4 },
    safeAlertText: { fontSize: 14, fontWeight: 'bold', color: '#38a169', marginTop: 4 },

    sectionHeaderTitle: { fontSize: 13, fontWeight: 'bold', color: '#8a8885', textTransform: 'lowercase', letterSpacing: 0.5, marginBottom: 16, fontFamily: 'Courier' },
    rosterContainer: { flex: 1, marginTop: 8 },
    rosterRowItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#ffffff',      // clean white tile backdrops
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderRadius: 16,                // matching the overall rounded system
        marginBottom: 12,                // separate rows into distinct floating blocks
        borderWidth: 1,
        borderColor: '#eae6df',          // razor-thin cream border
    },
    rosterLeftColumn: { flexDirection: 'row', alignItems: 'center' },
    statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 14 },
    // Safe is just a quiet, empty editorial hollow circle outline
    dotSafe: { borderWidth: 1.5, borderColor: '#8a8885', backgroundColor: 'transparent' },
    // Cooked flips to a solid warning anchor
    dotCooked: { backgroundColor: '#e53e3e' },
    rosterNameText: { fontSize: 16, fontWeight: '700', color: '#111111', letterSpacing: -0.3 },
    rosterTierText: { fontSize: 11, color: '#8a8885', fontFamily: 'Courier', marginTop: 2 },
    rosterRightColumn: { alignItems: 'flex-end' },
    streakPill: { backgroundColor: '#f5f3ef', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    rosterStreakText: { fontSize: 13, fontWeight: '700', color: '#111111' },

    profilePlaceholderText: { fontSize: 18, fontWeight: 'bold', color: '#111111', marginBottom: 6 },
    profileSubPlaceholderText: { fontSize: 13, color: '#8a8885', lineHeight: 18 },

    splashContainer: { flex: 1, backgroundColor: '#fbf9f5', justifyContent: 'center', alignItems: 'center' },
    splashContentBlock: { width: '100%', paddingHorizontal: 54, alignItems: 'flex-start' },
    splashTitleText: { fontSize: 32, fontWeight: '900', color: '#111111', marginBottom: 24, letterSpacing: -1 },
    progressTrackBar: { height: 2, width: '100%', backgroundColor: 'rgba(17, 17, 17, 0.08)', overflow: 'hidden' },
    progressFillLine: { height: '100%', backgroundColor: '#111111' },

    navFloatingContainer: { position: 'absolute', bottom: 24, left: 28, right: 28, height: 60, backgroundColor: 'transparent' },
    navBar: {
        position: 'relative',
        flexDirection: 'row',
        backgroundColor: '#eae6df', // muted cream-gray gutter channel
        borderRadius: 16,
        overflow: 'hidden',         // keeps the sliding block contained inside the wrapper bounds
        padding: 4,                 // tiny inner gutter frame spacing
    },
    navTab: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        zIndex: 2,                  // lifts the labels safely above the sliding background pill
    },
    navSlidingIndicator: {
        position: 'absolute',
        top: 4,
        bottom: 4,
        left: 4,                    // matches your padding offset gutter perfectly
        backgroundColor: '#000000', // stark black blocks matching your premium button aesthetic
        borderRadius: 12,           // tight rounding sitting inside the navBar frame
        zIndex: 1,
    },
    navTabText: { color: '#666666', fontWeight: '600', fontSize: 14 },
    activeNavTabText: { color: '#fbf9f5' },

    promptText: { fontSize: 24, fontWeight: 'bold', color: '#111111', marginBottom: 32, textAlign: 'left', lineHeight: 32, letterSpacing: -0.5 },
    inputField: { backgroundColor: '#ffffff', padding: 18, borderRadius: 0, color: '#111111', fontSize: 18, borderWidth: 1.5, borderColor: '#111111', marginBottom: 24, textAlign: 'left' },
    primaryButton: { backgroundColor: '#111111', paddingVertical: 18, borderRadius: 0, alignItems: 'center', marginTop: 10 },
    disabledButton: { backgroundColor: '#e8e6e1', opacity: 0.5 },
    buttonText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold', letterSpacing: 0.5 },
    tierCard: { backgroundColor: '#ffffff', padding: 20, borderRadius: 0, marginBottom: 16, borderWidth: 1, borderColor: '#e8e6e1' },
    activeTierCard: { borderColor: '#111111', borderWidth: 2, backgroundColor: '#ffffff' },
    tierTitle: { fontSize: 16, fontWeight: 'bold', color: '#111111', marginBottom: 6 },
    tierDesc: { color: '#666461', fontSize: 13, lineHeight: 18 },
    choiceTile: { backgroundColor: '#ffffff', padding: 20, borderRadius: 0, marginBottom: 16, borderWidth: 1, borderColor: '#e8e6e1' },
    activeChoiceTile: { borderColor: '#111111', borderWidth: 2 },
    choiceTitle: { color: '#111111', fontSize: 16, fontWeight: 'bold', marginBottom: 6 },
    choiceDesc: { color: '#666461', fontSize: 13, lineHeight: 18 },
    calendarTriggerButton: { backgroundColor: '#111111', paddingVertical: 12, paddingHorizontal: 16, alignSelf: 'flex-start', marginBottom: 16 },
    calendarTriggerText: { color: '#ffffff', fontSize: 12, fontWeight: 'bold', fontFamily: 'Courier' },
    sealButton: { backgroundColor: '#111111', paddingVertical: 18, borderRadius: 0, alignItems: 'center', marginTop: 20 },
    sealButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold', letterSpacing: 0.5 },
});