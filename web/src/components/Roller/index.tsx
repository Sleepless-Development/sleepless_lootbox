import React, { useEffect, useState, useRef } from "react";
import { RollItem } from "../../types";
import ItemCard from "../ItemCard";
import styles from "./index.module.css";
import rollSound from "../../assets/roll.mp3";

interface RollerProps {
    pool: RollItem[];
    winnerIndex: number;
    caseLabel: string;
    onComplete: (winner: RollItem) => void;
}

const Roller: React.FC<RollerProps> = ({ pool, winnerIndex, caseLabel, onComplete }) => {
    const [isRolling, setIsRolling] = useState(false);
    const [translateX, setTranslateX] = useState(0);
    const [showWinHighlight, setShowWinHighlight] = useState(false);
    const [displayWinnerIndex, setDisplayWinnerIndex] = useState(winnerIndex);

    const rollerRef = useRef<HTMLDivElement>(null);
    const viewportRef = useRef<HTMLDivElement>(null);
    const rollAudioRef = useRef<HTMLAudioElement | null>(null);
    const hasCompletedRef = useRef(false);
    const actualWinnerIndexRef = useRef(winnerIndex);

    const CARD_WIDTH = 120;
    const CARD_GAP = 12;
    const CARD_TOTAL = CARD_WIDTH + CARD_GAP;
    const REPEAT_COUNT = 5;

    const extendedPool = React.useMemo(() => {
        const repeated: RollItem[] = [];
        for (let i = 0; i < REPEAT_COUNT; i++) {
            repeated.push(...pool);
        }
        return repeated;
    }, [pool]);

    // Keep the winner in a middle repeat so cards stay on both sides.
    const adjustedWinnerIndex = React.useMemo(() => {
        const middleRepeat = Math.floor(REPEAT_COUNT / 2);
        return middleRepeat * pool.length + winnerIndex;
    }, [pool.length, winnerIndex]);

    actualWinnerIndexRef.current = winnerIndex; // Keep original for reporting correct item

    useEffect(() => {
        if (pool.length === 0) return;

        hasCompletedRef.current = false;
        setShowWinHighlight(false);
        setDisplayWinnerIndex(adjustedWinnerIndex);
        setTranslateX(0);
        setIsRolling(false);

        const startDelay = setTimeout(() => {
            const viewportWidth = viewportRef.current?.offsetWidth || 900;
            const viewportCenter = viewportWidth / 2;

            // Land the winning card's center on the viewport center.
            const cardCenterPosition = adjustedWinnerIndex * CARD_TOTAL + CARD_WIDTH / 2;
            const scrollPosition = cardCenterPosition - viewportCenter;

            setIsRolling(true);
            setTranslateX(scrollPosition);

            if (rollAudioRef.current) {
                rollAudioRef.current.currentTime = 0;
                rollAudioRef.current.play().catch(() => {});
            }
        }, 100);

        return () => clearTimeout(startDelay);
    }, [pool, winnerIndex, adjustedWinnerIndex, CARD_TOTAL, CARD_WIDTH]);

    useEffect(() => {
        if (!isRolling || hasCompletedRef.current) return;

        const completionTimer = setTimeout(() => {
            if (hasCompletedRef.current) return;
            hasCompletedRef.current = true;

            const winnerIdx = actualWinnerIndexRef.current;

            setDisplayWinnerIndex(winnerIdx);
            setShowWinHighlight(true);

            if (rollAudioRef.current) {
                rollAudioRef.current.pause();
            }

            setTimeout(() => {
                const winner = pool[winnerIdx];
                if (winner) {
                    onComplete(winner);
                }
            }, 100);
        }, 5000);

        return () => clearTimeout(completionTimer);
    }, [isRolling, pool, onComplete]);

    const trackClasses = [styles.track, isRolling && styles.trackRolling].filter(Boolean).join(" ");

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h2 className={styles.title}>{caseLabel}</h2>
                <p className={styles.subtitle}>Opening...</p>
            </div>

            <div className={styles.viewport} ref={viewportRef}>
                <div className={styles.marker} />
                <div className={styles.markerGlow} />

                <div className={`${styles.fade} ${styles.fadeLeft}`} />
                <div className={`${styles.fade} ${styles.fadeRight}`} />

                <div
                    ref={rollerRef}
                    className={trackClasses}
                    style={{
                        transform: `translateX(${-translateX}px)`,
                        transitionDuration: `5000ms`,
                    }}
                >
                    {extendedPool.map((item, index) => {
                        const isWinner = showWinHighlight && index === displayWinnerIndex;
                        const itemClasses = [styles.item, isWinner && styles.itemWinner].filter(Boolean).join(" ");

                        return (
                            <div key={`${item.name}-${index}-${Math.floor(index / pool.length)}`} className={itemClasses}>
                                <ItemCard item={item} showChance={false} highlighted={isWinner} />
                            </div>
                        );
                    })}
                </div>
            </div>

            <audio ref={rollAudioRef} src={rollSound} preload="auto" />
        </div>
    );
};

export default Roller;
