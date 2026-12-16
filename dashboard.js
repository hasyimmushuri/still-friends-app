import React, { useState, useEffect, useRef } from 'react';
import {
    StyleSheet,
    Text,
    View,
    FlatList,
    TouchableOpacity,
    Modal,
    TextInput,
    Animated,
    Easing,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import BubbleParticles from './BubbleParticles';

const formatDaysAgo = (days) => {
    if (days === 0) return 'today';
    if (days === 1) return '1 day ago';
    return `${days} days ago`;
};

const formatLifetimeDays = (days) => (days === 1 ? '1 day' : `${days} days`);

const resolveTierInfo = (friendshipTiers, tierValue) => {
    const tierKey = String(tierValue || '').trim().toLowerCase();
    const matched = Object.values(friendshipTiers || {}).find(
        t => t.label === tierKey || t.id === tierKey
    );
    if (matched) return { label: matched.label, limitDays: matched.limitDays };
    if (tierKey === 'the trusted ones' || tierKey === 'super close!') {
        return { label: tierValue || 'the trusted ones', limitDays: 14 };
    }
    if (tierKey === 'the day 1s!') {
        return { label: 'the day 1s', limitDays: 90 };
    }
    return { label: tierValue || 'the homies', limitDays: 30 };
};

export default function Dashboard({ friendsData, onAddFriendPress, friendshipTiers, onRemoveFriend, onResetDrift }) {
    const [checkInFriend, setCheckInFriend] = useState(null);
    const [checkInPhase, setCheckInPhase] = useState('scanning');
    const [hangoutNote, setHangoutNote] = useState('');
    const pulseAnim = useRef(new Animated.Value(0.35)).current;

    useEffect(() => {
        if (!checkInFriend || checkInPhase !== 'scanning') {
            pulseAnim.setValue(0.35);
            return undefined;
        }

        const pulseLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 550,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 0.35,
                    duration: 550,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );
        pulseLoop.start();

        const scanTimer = setTimeout(() => {
            setCheckInPhase('confirm');
        }, 1700);

        return () => {
            clearTimeout(scanTimer);
            pulseLoop.stop();
        };
    }, [checkInFriend, checkInPhase, pulseAnim]);

    const openCheckInModal = (friend) => {
        setHangoutNote('');
        setCheckInPhase('scanning');
        setCheckInFriend(friend);
    };

    const closeCheckInModal = () => {
        setCheckInFriend(null);
        setCheckInPhase('scanning');
        setHangoutNote('');
    };

    const handleConfirmCheckIn = () => {
        if (!checkInFriend) return;
        onResetDrift(checkInFriend.id, hangoutNote);
        closeCheckInModal();
    };

    const renderFriendCard = ({ item }) => {
        const { label: activeTierLabel, limitDays } = resolveTierInfo(friendshipTiers, item.tier);
        const driftDays = item.driftDays ?? 0;
        const isDrifting = item.isDrifting ?? (item.status === 'drifting...' || driftDays >= limitDays);
        const statusLabel = item.status || (isDrifting ? 'drifting...' : 'safe');

        return (
            <View style={[styles.card, isDrifting && styles.cookedCard]}>
                <View style={styles.cardHeader}>
                    <Text style={styles.friendName}>{String(item.name || '').toLowerCase()}</Text>
                    <View style={[styles.statusBadge, isDrifting ? styles.cookedBadge : styles.safeBadge]}>
                        <Text style={[styles.statusText, isDrifting ? styles.cookedStatusText : styles.safeStatusText]}>
                            {statusLabel.toLowerCase()}
                        </Text>
                    </View>
                </View>

                <View style={styles.metricsContainer}>
                    <View style={styles.metricBlock}>
                        <Text style={styles.metricLabel}>last met</Text>
                        <Text style={[styles.metricValue, isDrifting && { color: '#e53e3e' }]}>
                            {formatDaysAgo(driftDays)}
                        </Text>
                        <Text style={styles.metricSub}>reset every {limitDays}d</Text>
                    </View>
                    <View style={styles.metricBlock}>
                        <Text style={styles.metricLabel}>on-time streak</Text>
                        <Text style={styles.metricValue}>🔥 {item.streak ?? 1}</Text>
                        <Text style={styles.metricSub}>{activeTierLabel.toLowerCase()}</Text>
                    </View>
                </View>

                {item.lastHangoutNote ? (
                    <View style={styles.notePill}>
                        <Text style={styles.noteLabel}>last hangout</Text>
                        <Text style={styles.noteText} numberOfLines={2}>
                            "{item.lastHangoutNote}"
                        </Text>
                    </View>
                ) : null}

                {/* Lifetime Tracker */}
                <Text style={styles.lifetimeStatement}>
                    you've been in each other's lives for {formatLifetimeDays(item.lifetimeDays ?? 1)}
                </Text>

                {/* Action Row */}
                <View style={styles.actionRow}>
                    <TouchableOpacity
                        style={styles.linkUpButton}
                        onPress={() => openCheckInModal(item)}
                    >
                        <Text style={styles.linkUpButtonText}>in-person check-in</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.removeButton}
                        onPress={() => onRemoveFriend(item.id, item.name)}
                    >
                        <Text style={styles.removeButtonText}>remove</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {/* MATCHED: Exactly mirrors the main page header margins */}
            <View style={styles.headerContainer}>
                <Text style={styles.appTitle}>still friends?</Text>
                <TouchableOpacity style={styles.addButton} onPress={onAddFriendPress}>
                    <Text style={styles.addButtonText}>+ add friend</Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={friendsData}
                renderItem={renderFriendCard}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContainer}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyStateWrapper}>
                        <BubbleParticles />
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyTitle}>ready to add your friends?</Text>
                            <Text style={styles.emptySubtitle}>nobody here yet, add the people you don't wanna drift from.</Text>
                            <TouchableOpacity style={styles.emptyAddButton} onPress={onAddFriendPress}>
                                <Text style={styles.emptyAddButtonText}>+ add your first friend</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                }
            />

            <Modal
                visible={Boolean(checkInFriend)}
                transparent
                animationType="fade"
                onRequestClose={closeCheckInModal}
            >
                <KeyboardAvoidingView
                    style={styles.modalOverlay}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <View style={styles.modalCard}>
                        {checkInPhase === 'scanning' ? (
                            <View style={styles.scanningContainer}>
                                <Animated.View style={[styles.scanDot, { opacity: pulseAnim }]} />
                                <Text style={styles.modalEyebrow}>proximity check</Text>
                                <Text style={styles.modalTitle}>scanning for nearby device...</Text>
                                <Text style={styles.modalSubtitle}>
                                    verifying you're actually with {String(checkInFriend?.name || '').toLowerCase()} right now.
                                </Text>
                                <TouchableOpacity style={styles.modalCancelButton} onPress={closeCheckInModal}>
                                    <Text style={styles.modalCancelText}>cancel</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (() => {
                            const { limitDays } = resolveTierInfo(friendshipTiers, checkInFriend?.tier);
                            const driftDays = checkInFriend?.driftDays ?? 0;
                            const missedWindow = checkInFriend?.status === 'drifting...' || driftDays >= limitDays;
                            const nextStreak = missedWindow ? 1 : (checkInFriend?.streak || 0) + 1;

                            return (
                                <View>
                                    <Text style={styles.modalEyebrow}>device nearby</Text>
                                    <Text style={styles.modalTitle}>
                                        confirm in-person hangout with {String(checkInFriend?.name || '').toLowerCase()}
                                    </Text>
                                    <Text style={[styles.streakOutcomeText, missedWindow ? styles.streakResetText : styles.streakKeepText]}>
                                        {missedWindow
                                            ? `missed ${limitDays}d reset timing · on-time streak resets to 1`
                                            : `within ${limitDays}d reset timing · on-time streak → ${nextStreak}`}
                                    </Text>

                                    <Text style={styles.noteInputLabel}>what did you guys do? (optional)</Text>
                                <TextInput
                                    style={styles.noteInput}
                                    placeholder="grabbed supper, caught up..."
                                    placeholderTextColor="#8a8885"
                                    value={hangoutNote}
                                    onChangeText={setHangoutNote}
                                    maxLength={80}
                                    returnKeyType="done"
                                />

                                <TouchableOpacity style={styles.modalConfirmButton} onPress={handleConfirmCheckIn}>
                                    <Text style={styles.modalConfirmText}>confirm hangout</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.modalCancelButton} onPress={closeCheckInModal}>
                                    <Text style={styles.modalCancelText}>cancel</Text>
                                </TouchableOpacity>
                            </View>
                            );
                        })()}
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    // UNIFIED: Stripped inner nested overrides so it aligns perfectly with Main Sheet
    container: { flex: 1, backgroundColor: '#fbf9f5', paddingHorizontal: 28 },

    // UNIFIED: Matched exact marginTop: 40 and marginBottom: 30 from main layout
    headerContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 40, marginBottom: 30 },
    appTitle: { fontSize: 22, fontWeight: '900', color: '#111111', letterSpacing: -0.5 },

    addButton: { backgroundColor: '#111111', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
    addButtonText: { color: '#ffffff', fontSize: 13, fontWeight: 'bold', textTransform: 'lowercase' },

    listContainer: { paddingTop: 10, paddingBottom: 110 },

    card: { backgroundColor: '#ffffff', padding: 24, borderRadius: 20, marginBottom: 20, borderWidth: 1, borderColor: '#e8e6e1' },
    cookedCard: { borderColor: '#e53e3e', borderWidth: 2 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    friendName: { fontSize: 20, fontWeight: 'bold', color: '#111111', letterSpacing: -0.5 },

    statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
    safeBadge: { backgroundColor: '#f0fdf4' },
    cookedBadge: { backgroundColor: '#fff5f5' },
    statusText: { fontSize: 11, fontWeight: 'bold' },
    safeStatusText: { color: '#38a169' },
    cookedStatusText: { color: '#e53e3e' },

    metricsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#edf2f7', paddingBottom: 16 },
    metricBlock: { flex: 1 },
    metricLabel: { fontSize: 11, color: '#8a8885', textTransform: 'lowercase', letterSpacing: 0.5, marginBottom: 4 },
    metricValue: { fontSize: 18, fontWeight: 'bold', color: '#111111' },
    metricSub: { fontSize: 11, fontFamily: 'Courier', color: '#8a8885', marginTop: 4 },
    lifetimeStatement: { fontSize: 14, fontWeight: '600', color: '#4a5568', textAlign: 'center', marginBottom: 20, fontStyle: 'italic' },
    actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

    linkUpButton: { backgroundColor: '#111111', paddingVertical: 14, paddingHorizontal: 20, borderRadius: 14, flex: 1, marginRight: 12, alignItems: 'center' },
    linkUpButtonText: { color: '#ffffff', fontSize: 14, fontWeight: 'bold', textTransform: 'lowercase' },

    removeButton: { paddingVertical: 14, paddingHorizontal: 16, backgroundColor: '#f5f3ef', borderRadius: 14 },
    removeButtonText: { color: '#8a8885', fontSize: 13, fontWeight: 'bold', textTransform: 'lowercase' },

    emptyStateWrapper: { position: 'relative', marginTop: 20, marginBottom: 32 },
    emptyState: { backgroundColor: '#ffffff', padding: 28, borderRadius: 20, borderWidth: 1, borderColor: '#e8e6e1', alignItems: 'flex-start', zIndex: 1 },
    emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#111111', marginBottom: 8 },
    emptySubtitle: { fontSize: 13, color: '#666461', lineHeight: 20, marginBottom: 20 },
    emptyAddButton: { backgroundColor: '#111111', paddingVertical: 12, paddingHorizontal: 18, borderRadius: 12 },
    emptyAddButtonText: { color: '#ffffff', fontSize: 13, fontWeight: 'bold' },

    notePill: { backgroundColor: '#f5f3ef', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, marginBottom: 16 },
    noteLabel: { fontSize: 10, fontFamily: 'Courier', color: '#8a8885', marginBottom: 4, textTransform: 'lowercase' },
    noteText: { fontSize: 13, color: '#111111', fontStyle: 'italic' },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(17, 17, 17, 0.45)', justifyContent: 'center', paddingHorizontal: 28 },
    modalCard: { backgroundColor: '#fbf9f5', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: '#e8e6e1' },
    scanningContainer: { alignItems: 'flex-start' },
    scanDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#111111', marginBottom: 16 },
    modalEyebrow: { fontSize: 11, fontFamily: 'Courier', fontWeight: 'bold', color: '#8a8885', marginBottom: 8, textTransform: 'lowercase' },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#111111', letterSpacing: -0.4, lineHeight: 26, marginBottom: 12 },
    streakOutcomeText: { fontSize: 12, fontFamily: 'Courier', fontWeight: 'bold', marginBottom: 14 },
    streakKeepText: { color: '#38a169' },
    streakResetText: { color: '#e53e3e' },
    modalSubtitle: { fontSize: 13, color: '#666461', lineHeight: 19, marginBottom: 20 },
    noteInputLabel: { fontSize: 12, fontFamily: 'Courier', color: '#666461', marginBottom: 8, marginTop: 4 },
    noteInput: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#111111', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#111111', marginBottom: 18 },
    modalConfirmButton: { backgroundColor: '#111111', paddingVertical: 14, borderRadius: 14, alignItems: 'center', marginBottom: 10 },
    modalConfirmText: { color: '#ffffff', fontSize: 14, fontWeight: 'bold', textTransform: 'lowercase' },
    modalCancelButton: { paddingVertical: 10, alignItems: 'center' },
    modalCancelText: { color: '#8a8885', fontSize: 13, fontWeight: 'bold', textTransform: 'lowercase' }
});