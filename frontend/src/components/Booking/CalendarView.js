import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const CalendarView = ({ onDateSelect, selectedDate, availableDates = [] }) => {
    const { language } = useLanguage();
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [calendarDays, setCalendarDays] = useState([]);

    useEffect(() => {
        generateCalendar();
    }, [currentMonth]);

    const generateCalendar = () => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();
        
        const firstDayOfMonth = new Date(year, month, 1);
        const lastDayOfMonth = new Date(year, month + 1, 0);
        
        const startDayOfWeek = firstDayOfMonth.getDay();
        const daysInMonth = lastDayOfMonth.getDate();
        
        const days = [];
        
        // Previous month days
        const prevMonthLastDay = new Date(year, month, 0).getDate();
        for (let i = startDayOfWeek - 1; i >= 0; i--) {
            days.push({
                date: new Date(year, month - 1, prevMonthLastDay - i),
                isCurrentMonth: false,
                isToday: false,
                isSelected: false,
                isAvailable: false
            });
        }
        
        // Current month days
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        for (let i = 1; i <= daysInMonth; i++) {
            const date = new Date(year, month, i);
            const isToday = date.getTime() === today.getTime();
            const isSelected = selectedDate && date.toDateString() === selectedDate.toDateString();
            const dateStr = date.toISOString().split('T')[0];
            const isAvailable = availableDates.includes(dateStr);
            
            days.push({
                date,
                isCurrentMonth: true,
                isToday,
                isSelected,
                isAvailable
            });
        }
        
        // Next month days
        const remainingDays = 42 - days.length;
        for (let i = 1; i <= remainingDays; i++) {
            days.push({
                date: new Date(year, month + 1, i),
                isCurrentMonth: false,
                isToday: false,
                isSelected: false,
                isAvailable: false
            });
        }
        
        setCalendarDays(days);
    };

    const changeMonth = (increment) => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + increment, 1));
    };

    const weekdays = language === 'sw' 
        ? ['J2', 'J3', 'J4', 'J5', 'J6', 'J7', 'J1']
        : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const monthNames = language === 'sw'
        ? ['Januari', 'Februari', 'Machi', 'Aprili', 'Mei', 'Juni', 'Julai', 'Agosti', 'Septemba', 'Oktoba', 'Novemba', 'Desemba']
        : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    const styles = {
        container: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '20px'
        },
        header: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px'
        },
        monthTitle: {
            fontSize: '18px',
            fontWeight: '600',
            color: 'var(--text-primary)'
        },
        navButton: {
            background: 'none',
            border: 'none',
            fontSize: '20px',
            cursor: 'pointer',
            padding: '8px 12px',
            borderRadius: '8px',
            transition: 'background 0.2s'
        },
        weekdaysRow: {
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            textAlign: 'center',
            marginBottom: '10px'
        },
        weekdayCell: {
            padding: '10px',
            fontWeight: '600',
            fontSize: '12px',
            color: 'var(--text-secondary)'
        },
        daysGrid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: '4px'
        },
        dayCell: {
            aspectRatio: '1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '14px',
            transition: 'all 0.2s'
        },
        currentMonthDay: {
            color: 'var(--text-primary)'
        },
        otherMonthDay: {
            color: 'var(--text-tertiary)'
        },
        today: {
            background: 'var(--primary)',
            color: 'white'
        },
        selected: {
            background: 'var(--primary)',
            color: 'white'
        },
        available: {
            background: '#d1fae5',
            color: '#065f46',
            cursor: 'pointer'
        },
        unavailable: {
            background: '#fee2e2',
            color: '#991b1b',
            cursor: 'not-allowed'
        },
        normal: {
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)',
            cursor: 'pointer'
        }
    };

    const getDayStyle = (day) => {
        if (day.isSelected) return styles.selected;
        if (day.isToday) return styles.today;
        if (!day.isCurrentMonth) return styles.otherMonthDay;
        if (day.isAvailable) return styles.available;
        return styles.normal;
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <button 
                    style={styles.navButton}
                    onClick={() => changeMonth(-1)}
                    onMouseEnter={(e) => e.target.style.background = 'var(--gray-200)'}
                    onMouseLeave={(e) => e.target.style.background = 'none'}
                >
                    ◀
                </button>
                <span style={styles.monthTitle}>
                    {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                </span>
                <button 
                    style={styles.navButton}
                    onClick={() => changeMonth(1)}
                    onMouseEnter={(e) => e.target.style.background = 'var(--gray-200)'}
                    onMouseLeave={(e) => e.target.style.background = 'none'}
                >
                    ▶
                </button>
            </div>

            <div style={styles.weekdaysRow}>
                {weekdays.map(day => (
                    <div key={day} style={styles.weekdayCell}>{day}</div>
                ))}
            </div>

            <div style={styles.daysGrid}>
                {calendarDays.map((day, idx) => (
                    <div
                        key={idx}
                        style={{
                            ...styles.dayCell,
                            ...getDayStyle(day),
                            ...(!day.isCurrentMonth && styles.otherMonthDay),
                            ...(day.isToday && !day.isSelected && styles.today),
                            ...(day.isAvailable && styles.available)
                        }}
                        onClick={() => {
                            if (day.isAvailable || (day.isCurrentMonth && !day.isAvailable)) {
                                onDateSelect(day.date);
                            }
                        }}
                    >
                        {day.date.getDate()}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default CalendarView;