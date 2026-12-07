import { useEffect, useState } from "react";

export function useCountdown(deadlineIso: string): number {
  const calculate = () =>
    Math.max(
      0,
      Math.ceil(
        (new Date(deadlineIso).getTime() - Date.now()) / 1000,
      ),
    );

  const [seconds, setSeconds] = useState(calculate);

  useEffect(() => {
    const update = () => {
      setSeconds(
        Math.max(
          0,
          Math.ceil(
            (new Date(deadlineIso).getTime() - Date.now()) / 1000,
          ),
        ),
      );
    };

    update();

    const timer = window.setInterval(update, 1000);

    return () => window.clearInterval(timer);
  }, [deadlineIso]);

  return seconds;
}