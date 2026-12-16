import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, SafeAreaView, Alert, ScrollView, Animated, Easing} from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Import memory engine
import Dashboard from './dashboard';
import BubbleParticles from './BubbleParticles';

// Key identifier for local storage memory track
const STORAGE_KEY = '@still_friends_bonds';

// Central configuration source of truth for the entire app ecosystem
export const FRIENDSHIP_TIERS = {
    inner: {
        id: 'inner',
        label: 'super close!',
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
                const storedData = await AsyncStorage.getItem(STORAGE_KEY);
                if (storedData !== null) {
                    // Memory found, parse string package back into clean state
                    setFriends(JSON.parse(storedData));
                } else {
                    // First boot starts with an empty roster
                    setFriends([]);
                    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([]));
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
    const navLayoutWidth = useRef(0);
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

    const handleSealPact = () => {
        if (!historyStyle) {
            Alert.alert("wait", "choose when this bond started first.");
            return;
        }

        const tierLabels = {
            inner: 'super close!',
            homies: 'the homies!',
            dayones: 'the day 1s!'
        };

        let calculatedDays = 1;
        if (historyStyle === 'backdate') {
            const today = new Date();
            const differenceInTime = today.getTime() - bondDate.getTime();
            const totalDays = Math.floor(differenceInTime / (1000 * 3600 * 24));
            calculatedDays = totalDays > 0 ? totalDays : 1;
        }

        const newFriend = {
            id: Date.now().toString(),
            name: friendName.trim().toLowerCase(),
            tier: tierLabels[selectedTier],
            driftDays: 0,
            status: 'safe',
            lifetimeDays: calculatedDays,
            streak: 1
        };

        // Added storage persistence hook
        persistToStorage([newFriend, ...friends]);

        Alert.alert(
            "🤝 pact sealed!",
            `you've added ${friendName.toLowerCase()} under ${tierLabels[selectedTier]}.`,
            [{
                text: "go to dashboard", onPress: () => {
                    setStep(1);
                    setFriendName('');
                    setSelectedTier(null);
                    setHistoryStyle(null);
                    setBondDate(new Date());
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

    const getTierLimitDays = (tierValue) => {
        const key = String(tierValue || '').trim().toLowerCase();
        if (key === 'the trusted ones' || key === 'super close!' || key === 'inner') return 14;
        if (key === 'the day 1s!' || key === 'the day 1s' || key === 'dayones') return 90;
        const matched = Object.values(FRIENDSHIP_TIERS).find(
            t => t.label === key || t.id === key
        );
        return matched ? matched.limitDays : 30;
    };

    const handleResetDrift = (friendId, hangoutNote = '') => {
        const now = new Date();
        const nowIso = now.toISOString();
        const trimmedNote = String(hangoutNote || '').trim();
        const modifiedList = friends.map(friend => {
            if (friend.id === friendId) {
                const limitDays = getTierLimitDays(friend.tier);
                const currentDriftDays = friend.lastLinkUpDate
                    ? Math.max(0, Math.floor((now.getTime() - new Date(friend.lastLinkUpDate).getTime()) / (1000 * 3600 * 24)))
                    : (friend.driftDays ?? 0);
                const missedWindow = friend.status === 'drifting...' || currentDriftDays >= limitDays;
                const nextStreak = missedWindow ? 1 : (friend.streak || 0) + 1;

                return {
                    ...friend,
                    lastLinkUpDate: nowIso,
                    driftDays: 0,
                    status: 'safe',
                    streak: nextStreak,
                    lastHangoutNote: trimmedNote || null,
                };
            }
            return friend;
        });

        // Added storage persistence hook upon index reset manipulation
        persistToStorage(modifiedList);
    };

    const renderBottomNav = () => {
        if (currentScreen === 'onboarding') return null;

        const tabWidth = navLayoutWidth.current / 3;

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
                        navLayoutWidth.current = event.nativeEvent.layout.width;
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

   if (currentScreen === 'dashboard') {
    return (
        // Changed from View to SafeAreaView to lock the top notch spacing
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fbf9f5' }}>
            <Dashboard
                friendsData={friends}
                friendshipTiers={FRIENDSHIP_TIERS}
                onAddFriendPress={() => setCurrentScreen('onboarding')}
                onRemoveFriend={handleRemoveFriend}
                onResetDrift={handleResetDrift}
            />
            
            {/* RENDER NAKED: Perfectly mirrors your Home screen hierarchy now */}
            {renderBottomNav()}
        </SafeAreaView>
    );
}

    const totalBonds = friends?.length || 0;

    const breakingStreaks = friends?.filter(f => {
        // Find the matching configuration block by matching labels or lookups
        const tierConfig = Object.values(FRIENDSHIP_TIERS).find(
            t => t.label === f.tier?.toLowerCase()
        );

        // Use the limit directly from your central dictionary (fallback to 30)
        const limit = tierConfig ? tierConfig.limitDays : 30;

        const lastLinkUp = f.lastLinkUpDate ? new Date(f.lastLinkUpDate) : new Date();
        const diffInDays = Math.floor((new Date() - lastLinkUp) / (1000 * 3600 * 24));

        return diffInDays > limit;
    }).length || 0;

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
                        {totalBonds === 0 ? (
                            <Text style={styles.safeAlertText}>✨ ready to add your friends?</Text>
                        ) : breakingStreaks > 0 ? (
                            <Text style={styles.warningAlertText}>🚨 {breakingStreaks} link-up streaks at risk</Text>
                        ) : (
                            <Text style={styles.safeAlertText}>✨ all bonds are currently holding solid</Text>
                        )}
                        {totalBonds > 0 && (
                            <Text style={styles.streakLegendText}>
                                🔥 = meetups completed within reset timing
                            </Text>
                        )}
                    </Animated.View>
                    {/* ─────────────────────────────────── */}

                    <ScrollView
                        style={styles.rosterContainer}
                        contentContainerStyle={{ paddingBottom: 110, paddingTop: friends.length === 0 ? 18 : 4 }}
                        showsVerticalScrollIndicator={false}
                    >
                        {friends.length === 0 ? (
                            <View style={styles.emptyRosterWrapper}>
                                <BubbleParticles />
                                <View style={styles.emptyRosterCard}>
                                    <Text style={styles.emptyRosterTitle}>ready to add your friends?</Text>
                                    <Text style={styles.emptyRosterDesc}>
                                        nobody here yet, add the people you don't wanna drift from.
                                    </Text>
                                    <TouchableOpacity
                                        style={styles.emptyRosterButton}
                                        onPress={() => setCurrentScreen('onboarding')}
                                    >
                                        <Text style={styles.emptyRosterButtonText}>+ add your first friend</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ) : (
                            friends.map(f => {
                                // Determine status color for the micro-indicator dot
                                const isDrifting = f.status === 'drifting...';

                                return (
                                    <View key={f.id} style={styles.rosterRowItem}>
                                        {/* Left Column: Status Dot & Handle */}
                                        <View style={styles.rosterLeftColumn}>
                                            <View style={[styles.statusDot, isDrifting ? styles.dotCooked : styles.dotSafe]} />
                                            <View>
                                                <Text style={styles.rosterNameText}>{f.name.toLowerCase()}</Text>
                                                <Text style={styles.rosterTierText}>{f.tier?.toLowerCase() || 'the homies'}</Text>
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
                            })
                        )}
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
                    <Text style={styles.profileSubPlaceholderText}>standing by for future development.</Text>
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
                    <TouchableOpacity onPress={() => setCurrentScreen('dashboard')}>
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
    summaryBox: { backgroundColor: '#ffffff', padding: 24, borderWidth: 1, borderColor: '#e8e6e1', marginBottom: 32 },
    summaryLabel: { fontSize: 11, fontWeight: 'bold', color: '#8a8885', textTransform: 'lowercase', letterSpacing: 0.5, marginBottom: 12, fontFamily: 'Courier' },
    summaryCount: { fontSize: 18, fontWeight: 'bold', color: '#111111', marginBottom: 8 },
    warningAlertText: { fontSize: 14, fontWeight: 'bold', color: '#e53e3e', marginTop: 4 },
    safeAlertText: { fontSize: 14, fontWeight: 'bold', color: '#38a169', marginTop: 4 },
    streakLegendText: { fontSize: 11, color: '#8a8885', marginTop: 10, fontFamily: 'Courier' },
    rosterContainer: { flex: 1 },
    rosterRowItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#edf2f7' },
    rosterNameText: { fontSize: 16, fontWeight: 'bold', color: '#111111' },
    rosterStreakText: { fontSize: 14, fontWeight: '600', color: '#4a5568' },
    profilePlaceholderText: { fontSize: 18, fontWeight: 'bold', color: '#111111', marginBottom: 6 },
    profileSubPlaceholderText: { fontSize: 13, color: '#8a8885', lineHeight: 18 },

    splashContainer: { flex: 1, backgroundColor: '#fbf9f5', justifyContent: 'center', alignItems: 'center' },
    splashContentBlock: { width: '100%', paddingHorizontal: 54, alignItems: 'left' },
    splashTitleText: { fontSize: 32, fontWeight: '900', color: '#111111', marginBottom: 24, letterSpacing: -1 },
    progressTrackBar: { height: 2, width: '100%', backgroundColor: 'rgba(17, 17, 17, 0.08)', overflow: 'hidden' },
    progressFillLine: { height: '100%', backgroundColor: '#111111' },

    navFloatingContainer: { position: 'absolute', bottom: 24, left: 28, right: 28, height: 60, backgroundColor: 'transparent' },
    navBar: { flex: 1, backgroundColor: '#111111', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', borderRadius: 16, paddingHorizontal: 10 },
    navTab: { paddingVertical: 10, paddingHorizontal: 16 },
    activeNavTab: { borderBottomWidth: 1.5, borderBottomColor: '#ffffff' },
    navTabText: { color: '#8a8885', fontSize: 13, fontWeight: 'bold' },
    activeNavTabText: { color: '#ffffff' },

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
    navTabText: {
        color: '#666666',           // dim text colors when inactive
        fontWeight: '600',
        fontSize: 14,
    },
    activeNavTabText: {
        color: '#fbf9f5',           // warm canvas text snaps white/cream once highlighted by the black block
    },

    summaryBox: {
        backgroundColor: '#fbf9f5', // matches your warm editorial canvas
        borderRadius: 24,            // cloud-like rounding
        padding: 20,
        marginVertical: 16,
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

    rosterContainer: {
        flex: 1,
        marginTop: 8
    },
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
    rosterLeftColumn: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    // Inside your styles array:
    statusDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginRight: 14,
    },
    // Safe is just a quiet, empty editorial hollow circle outline
    dotSafe: {
        borderWidth: 1.5,
        borderColor: '#8a8885',
        backgroundColor: 'transparent'
    },
    // Cooked flips to a solid warning anchor
    dotCooked: {
        backgroundColor: '#e53e3e'
    },

    rosterNameText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#111111',
        letterSpacing: -0.3
    },
    rosterTierText: {
        fontSize: 11,
        color: '#8a8885',
        fontFamily: 'Courier',           // keeping that technical editorial subtext
        marginTop: 2,
    },
    rosterRightColumn: {
        alignItems: 'flex-end',
    },
    streakPill: {
        backgroundColor: '#f5f3ef',      // soft cream capsule
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    rosterStreakText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#111111'
    },
    emptyRosterWrapper: {
        position: 'relative',
        marginTop: 4,
        marginBottom: 32,
    },
    emptyRosterCard: {
        backgroundColor: '#ffffff',
        padding: 24,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#eae6df',
        zIndex: 1,
    },
    emptyRosterTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111111',
        marginBottom: 8,
    },
    emptyRosterDesc: {
        fontSize: 13,
        color: '#666461',
        lineHeight: 20,
        marginBottom: 18,
    },
    emptyRosterButton: {
        backgroundColor: '#111111',
        paddingVertical: 12,
        paddingHorizontal: 18,
        borderRadius: 12,
        alignSelf: 'flex-start',
    },
    emptyRosterButtonText: {
        color: '#ffffff',
        fontSize: 13,
        fontWeight: 'bold',
    },
});