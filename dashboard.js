import React from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, SafeAreaView } from 'react-native';

export default function Dashboard({ friendsData, onAddFriendPress, friendshipTiers, onRemoveFriend, onResetDrift }) {
    const renderFriendCard = ({ item }) => {
        // 2. Safely find the active tier config by looking up the label or matching the id
        const tierConfig = Object.values(friendshipTiers || {}).find(
            t => t.label === item.tier?.toLowerCase() || t.id === item.tier
        );

        // 3. Fallback gracefully to old data if nothing matches
        const activeTierLabel = tierConfig ? tierConfig.label : item.tier;

        const isDrifting = item.status === 'drifting...';

        return (
            <View style={[styles.card, isDrifting && styles.cookedCard]}>
                <View style={styles.cardHeader}>
                    <Text style={styles.friendName}>{item.name.toLowerCase()}</Text>
                    <View style={[styles.statusBadge, isDrifting ? styles.cookedBadge : styles.safeBadge]}>
                        <Text style={[styles.statusText, isDrifting ? styles.cookedStatusText : styles.safeStatusText]}>
                            {item.status.toLowerCase()}
                        </Text>
                    </View>
                </View>

                <View style={styles.metricsContainer}>
                    <View style={styles.metricBlock}>
                        <Text style={styles.metricLabel}>last met</Text>
                        <Text style={[styles.metricValue, isDrifting && { color: '#e53e3e' }]}>
                            {item.driftDays} days ago
                        </Text>
                    </View>
                    <View style={styles.metricBlock}>
                        {/* ◄ 4. SWITCH THIS LINE TO THE DYNAMIC CATEGORY LABEL */}
                        <Text style={styles.metricLabel}>{activeTierLabel.toLowerCase()}</Text>
                        <Text style={styles.metricValue}>🔥 {item.streak}</Text>
                    </View>
                </View>

                {/* Lifetime Tracker */}
                <Text style={styles.lifetimeStatement}>
                    you've been in each other's lives for {item.lifetimeDays} days
                </Text>

                {/* Action Row */}
                <View style={styles.actionRow}>
                    <TouchableOpacity
                        style={styles.linkUpButton}
                        onPress={() => onResetDrift(item.id)}
                    >
                        <Text style={styles.linkUpButtonText}>reset drift counter</Text>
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
        <SafeAreaView style={styles.container}>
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
            />
        </SafeAreaView>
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
    lifetimeStatement: { fontSize: 14, fontWeight: '600', color: '#4a5568', textAlign: 'center', marginBottom: 20, fontStyle: 'italic' },
    actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

    linkUpButton: { backgroundColor: '#111111', paddingVertical: 14, paddingHorizontal: 20, borderRadius: 14, flex: 1, marginRight: 12, alignItems: 'center' },
    linkUpButtonText: { color: '#ffffff', fontSize: 14, fontWeight: 'bold', textTransform: 'lowercase' },

    removeButton: { paddingVertical: 14, paddingHorizontal: 16, backgroundColor: '#f5f3ef', borderRadius: 14 },
    removeButtonText: { color: '#8a8885', fontSize: 13, fontWeight: 'bold', textTransform: 'lowercase' }
});