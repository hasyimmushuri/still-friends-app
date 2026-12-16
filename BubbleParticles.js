import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';

// Deterministic mini-particle specs around all edges of the card
const BUBBLE_SPECS = [
    // Top edge
    { size: 6, left: '8%', top: '2%', dx: -14, dy: -36, duration: 2200, delay: 0 },
    { size: 4, left: '16%', top: '0%', dx: -6, dy: -44, duration: 2500, delay: 420 },
    { size: 8, left: '25%', top: '3%', dx: 6, dy: -38, duration: 2100, delay: 840 },
    { size: 5, left: '34%', top: '1%', dx: -10, dy: -46, duration: 2600, delay: 1260 },
    { size: 7, left: '44%', top: '0%', dx: 4, dy: -42, duration: 2300, delay: 210 },
    { size: 4, left: '53%', top: '2%', dx: 12, dy: -40, duration: 2400, delay: 1580 },
    { size: 9, left: '62%', top: '1%', dx: -4, dy: -48, duration: 2700, delay: 630 },
    { size: 5, left: '72%', top: '3%', dx: 14, dy: -36, duration: 2050, delay: 1050 },
    { size: 6, left: '82%', top: '1%', dx: 18, dy: -42, duration: 2450, delay: 1470 },
    { size: 4, left: '91%', top: '4%', dx: 20, dy: -34, duration: 2150, delay: 1890 },

    // Right edge
    { size: 7, left: '98%', top: '18%', dx: 28, dy: -26, duration: 2350, delay: 320 },
    { size: 5, left: '99%', top: '36%', dx: 32, dy: -20, duration: 2150, delay: 960 },
    { size: 8, left: '98%', top: '54%', dx: 30, dy: -16, duration: 2500, delay: 1620 },
    { size: 4, left: '99%', top: '72%', dx: 26, dy: -22, duration: 2200, delay: 540 },
    { size: 6, left: '97%', top: '86%', dx: 24, dy: -18, duration: 2400, delay: 1180 },

    // Left edge
    { size: 6, left: '1%', top: '20%', dx: -28, dy: -24, duration: 2300, delay: 750 },
    { size: 4, left: '0%', top: '38%', dx: -32, dy: -18, duration: 2100, delay: 1380 },
    { size: 8, left: '1%', top: '56%', dx: -26, dy: -22, duration: 2550, delay: 180 },
    { size: 5, left: '0%', top: '74%', dx: -30, dy: -16, duration: 2250, delay: 1740 },
    { size: 7, left: '2%', top: '88%', dx: -22, dy: -20, duration: 2450, delay: 890 },

    // Bottom edge (emanating outward/downward from under the submerged card)
    { size: 6, left: '10%', top: '98%', dx: -16, dy: 30, duration: 2250, delay: 160 },
    { size: 4, left: '22%', top: '99%', dx: -10, dy: 36, duration: 2450, delay: 690 },
    { size: 8, left: '36%', top: '98%', dx: -4, dy: 32, duration: 2300, delay: 1120 },
    { size: 5, left: '50%', top: '99%', dx: 2, dy: 38, duration: 2550, delay: 390 },
    { size: 7, left: '64%', top: '98%', dx: 8, dy: 34, duration: 2350, delay: 1480 },
    { size: 4, left: '78%', top: '99%', dx: 12, dy: 32, duration: 2150, delay: 860 },
    { size: 6, left: '90%', top: '98%', dx: 16, dy: 28, duration: 2400, delay: 1820 },
];

/**
 * GPU-friendly continuous stream of mini bubbles emanating from an empty-state card.
 * Uses only native-driver transform + opacity (no per-frame shadow/elevation redraws).
 */
export default function BubbleParticles() {
    const progressValues = useRef(BUBBLE_SPECS.map(() => new Animated.Value(0))).current;

    useEffect(() => {
        const timers = [];
        const loops = [];

        progressValues.forEach((anim, index) => {
            const { duration, delay } = BUBBLE_SPECS[index];
            const startLoop = () => {
                anim.setValue(0);
                const loop = Animated.loop(
                    Animated.timing(anim, {
                        toValue: 1,
                        duration,
                        easing: Easing.out(Easing.quad),
                        useNativeDriver: true,
                    })
                );
                loops.push(loop);
                loop.start();
            };

            if (delay === 0) {
                startLoop();
            } else {
                timers.push(setTimeout(startLoop, delay));
            }
        });

        return () => {
            timers.forEach(clearTimeout);
            loops.forEach(loop => loop.stop());
        };
    }, [progressValues]);

    return (
        <View style={styles.layer} pointerEvents="none">
            {BUBBLE_SPECS.map((spec, index) => {
                const progress = progressValues[index];
                const translateX = progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, spec.dx],
                });
                const translateY = progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, spec.dy],
                });
                const scale = progress.interpolate({
                    inputRange: [0, 0.35, 1],
                    outputRange: [0.5, 1.05, 0.75],
                });
                const opacity = progress.interpolate({
                    inputRange: [0, 0.15, 0.75, 1],
                    outputRange: [0, 0.95, 0.65, 0],
                });

                return (
                    <Animated.View
                        key={index}
                        renderToHardwareTextureAndroid
                        style={[
                            styles.bubble,
                            {
                                width: spec.size,
                                height: spec.size,
                                borderRadius: spec.size / 2,
                                left: spec.left,
                                top: spec.top,
                                opacity,
                                transform: [{ translateX }, { translateY }, { scale }],
                            },
                        ]}
                    />
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    layer: {
        ...StyleSheet.absoluteFillObject,
        overflow: 'visible',
        zIndex: 0,
    },
    bubble: {
        position: 'absolute',
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#e6dfd3',
    },
});
