import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const TimeSlotPicker = ({ slots, selectedSlot, onSlotSelect, isLoading = false }) => {
    const { language } = useLanguage();

    const formatTime = (timeStr) => {
        const [hours, minutes] = timeStr.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const hour12 = hour % 12 || 12;
        return `${hour12}:${minutes} ${ampm}`;
    };

    const styles = {
        container: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '20px'
        },
        title: {
            fontSize: '18px',
            fontWeight: '600',
            marginBottom: '16px',
            color: 'var(--text-primary)'
        },
        slotsGrid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
            gap: '12px'
        },
        slotButton: {
            padding: '12px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            background: 'var(--bg-primary)',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            transition: 'all 0.2s',
            textAlign: 'center'
        },
        selectedSlot: {
            background: 'var(--primary)',
            color: 'white',
            borderColor: 'var(--primary)'
        },
        availableSlot: {
            color: 'var(--text-primary)'
        },
        noSlots: {
            textAlign: 'center',
            padding: '40px',
            color: 'var(--text-secondary)'
        },
        loadingText: {
            textAlign: 'center',
            padding: '40px',
            color: 'var(--text-secondary)'
        }
    };

    if (isLoading) {
        return (
            <div style={styles.container}>
                <h3 style={styles.title}>
                    ⏰ {t(language, 'select_time_slot') || 'Select Time Slot'}
                </h3>
                <div style={styles.loadingText}>
                    {t(language, 'loading_slots') || 'Loading available slots...'}
                </div>
            </div>
        );
    }

    if (!slots || slots.length === 0) {
        return (
            <div style={styles.container}>
                <h3 style={styles.title}>
                    ⏰ {t(language, 'select_time_slot') || 'Select Time Slot'}
                </h3>
                <div style={styles.noSlots}>
                    {t(language, 'no_available_slots') || 'No available time slots for this date'}
                </div>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <h3 style={styles.title}>
                ⏰ {t(language, 'select_time_slot') || 'Select Time Slot'}
            </h3>
            <div style={styles.slotsGrid}>
                {slots.map((slot, idx) => (
                    <button
                        key={idx}
                        style={{
                            ...styles.slotButton,
                            ...(selectedSlot === slot ? styles.selectedSlot : styles.availableSlot)
                        }}
                        onClick={() => onSlotSelect(slot)}
                        onMouseEnter={(e) => {
                            if (selectedSlot !== slot) {
                                e.target.style.background = 'var(--gray-200)';
                            }
                        }}
                        onMouseLeave={(e) => {
                            if (selectedSlot !== slot) {
                                e.target.style.background = 'var(--bg-primary)';
                            }
                        }}
                    >
                        {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default TimeSlotPicker;