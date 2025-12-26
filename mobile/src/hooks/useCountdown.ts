import { useState, useEffect } from 'react';

export const useCountdown = (targetDate: Date) => {
  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft(targetDate));

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(targetDate));
    }, 1000);

    return () => clearInterval(timer);
  }, [targetDate]);

  return timeLeft;
};

function calculateTimeLeft(targetDate: Date) {
  const difference = targetDate.getTime() - Date.now();

  if (difference <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, formatted: 'En cours' };
  }

  const days = Math.floor(difference / (1000 * 60 * 60 * 24));
  const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((difference / 1000 / 60) % 60);
  const seconds = Math.floor((difference / 1000) % 60);

  let formatted = '';

  if (days > 0) {
    if (days === 1) {
      formatted = `Demain à ${hours.toString().padStart(2, '0')}h`;
    } else {
      formatted = `Dans ${days}j ${hours}h`;
    }
  } else if (hours > 0) {
    formatted = `Dans ${hours}h ${minutes.toString().padStart(2, '0')}min`;
  } else {
    formatted = `Dans ${minutes} min ${seconds.toString().padStart(2, '0')} s`;
  }

  return { days, hours, minutes, seconds, formatted };
}
