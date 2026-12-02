import { useEffect, useRef, useState } from 'react';
import { GamepadConnectionState, InputAction, ResolvedGlyphFamily } from '../types/xmb';

const STICK_DEADZONE = 0.25;
const REPEAT_INITIAL_DELAY_MS = 360;
const REPEAT_INTERVAL_MS = 110;
const GUIDE_HOLD_DURATION_MS = 420;

interface DetectedPadProfile {
  family: ResolvedGlyphFamily;
  swapConfirmBack: boolean;
}

function detectPadProfile(id: string): DetectedPadProfile {
  const lower = id.toLowerCase();

  if (
    lower.includes('8bitdo') ||
    lower.includes('8bit') ||
    lower.includes('2dc8') ||
    lower.includes('sn30') ||
    lower.includes('sf30') ||
    lower.includes('nes30') ||
    lower.includes('fc30') ||
    lower.includes('m30') ||
    lower.includes('pro 2') ||
    lower.includes('nintendo') ||
    lower.includes('057e') ||
    lower.includes('snes') ||
    lower.includes('nes ') ||
    lower.includes('retrolink') ||
    lower.includes('buffalo') ||
    lower.includes('0583') ||
    lower.includes('0079') ||
    lower.includes('081f')
  ) {
    const isXInputMode = lower.includes('xinput') || lower.includes('xbox');
    return {
      family: '8bit',
      swapConfirmBack: !isXInputMode && (lower.includes('057e') || lower.includes('pro controller')),
    };
  }

  if (
    lower.includes('dualsense') ||
    lower.includes('dualshock') ||
    lower.includes('playstation') ||
    lower.includes('sony') ||
    lower.includes('054c') ||
    lower.includes('wireless controller')
  ) {
    return { family: 'playstation', swapConfirmBack: false };
  }

  return { family: 'xbox', swapConfirmBack: false };
}

function readPovHatDirection(pad: Gamepad): 'up' | 'down' | 'left' | 'right' | null {
  if (pad.axes.length <= 9) return null;
  const hat = pad.axes[9];
  if (hat === undefined || hat > 1.15 || hat < -1.15) return null;

  if (hat >= -1.05 && hat <= -0.82) return 'up';
  if (hat >= -0.58 && hat <= -0.28) return 'right';
  if (hat >= -0.02 && hat <= 0.3) return 'down';
  if (hat >= 0.56 && hat <= 0.88) return 'left';
  return null;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

export function useGamepadInput(
  onInput: (action: InputAction) => void,
  disabled = false
): GamepadConnectionState {
  const callbackRef = useRef(onInput);
  callbackRef.current = onInput;

  const [connection, setConnection] = useState<GamepadConnectionState>({
    connected: false,
    name: 'Keyboard',
    detectedFamily: 'playstation',
    mappingMode: 'keyboard',
  });

  // Keyboard fallback (including Home / F1 or holding M for Console Quick Menu)
  useEffect(() => {
    if (disabled) return;

    let keyHoldTimer: number | null = null;
    let keyHoldFired = false;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableElement(e.target)) {
        if (e.key === 'Escape') {
          e.preventDefault();
          callbackRef.current('back');
        }
        return;
      }

      if (e.key === 'Home' || e.key === 'F1') {
        if (!e.repeat) {
          e.preventDefault();
          callbackRef.current('guideHold');
        }
        return;
      }

      // Holding 'M' mimics holding the console middle Guide/PS/Home button
      if ((e.key === 'm' || e.key === 'M') && !e.repeat) {
        e.preventDefault();
        keyHoldFired = false;
        keyHoldTimer = window.setTimeout(() => {
          keyHoldFired = true;
          callbackRef.current('guideHold');
        }, GUIDE_HOLD_DURATION_MS);
        return;
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          callbackRef.current('up');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          callbackRef.current('down');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          callbackRef.current('left');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          callbackRef.current('right');
          break;
        case 'Enter':
        case ' ':
          if (!e.repeat) {
            e.preventDefault();
            callbackRef.current('confirm');
          }
          break;
        case 'Escape':
        case 'Backspace':
          if (!e.repeat) {
            e.preventDefault();
            callbackRef.current('back');
          }
          break;
        case 'Tab':
        case 'y':
        case 'Y':
        case 'o':
        case 'O':
          if (!e.repeat) {
            e.preventDefault();
            callbackRef.current('options');
          }
          break;
        case 'i':
        case 'I':
          if (!e.repeat) {
            e.preventDefault();
            callbackRef.current('optionsHold');
          }
          break;
        case 'r':
        case 'R':
          if (!e.repeat) {
            e.preventDefault();
            callbackRef.current('reorder');
          }
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'm' || e.key === 'M') {
        if (keyHoldTimer) {
          window.clearTimeout(keyHoldTimer);
          keyHoldTimer = null;
        }
        // Quick tap on M also opens Quick Menu for desktop convenience
        if (!keyHoldFired) {
          callbackRef.current('guideHold');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      if (keyHoldTimer) window.clearTimeout(keyHoldTimer);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [disabled]);

  // Gamepad API polling loop with Hold Middle/Guide Button & Hold Triangle/Y detection
  useEffect(() => {
    const syncConnectedGamepad = () => {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const activePad = Array.from(pads).find((p) => p && p.connected);
      if (activePad) {
        const profile = detectPadProfile(activePad.id);
        setConnection({
          connected: true,
          name: activePad.id,
          detectedFamily: profile.family,
          mappingMode: activePad.mapping === 'standard' ? 'standard' : 'dinput-hid',
        });
      } else {
        setConnection((prev) =>
          prev.connected
            ? {
                connected: false,
                name: 'Keyboard',
                detectedFamily: prev.detectedFamily,
                mappingMode: 'keyboard',
              }
            : prev
        );
      }
    };

    window.addEventListener('gamepadconnected', syncConnectedGamepad);
    window.addEventListener('gamepaddisconnected', syncConnectedGamepad);
    syncConnectedGamepad();

    let rafId = 0;
    let prevConfirm = false;
    let prevBack = false;
    let prevReorder = false;
    let guideDownSince: number | null = null;
    let guideFiredForHold = false;
    let optionsDownSince: number | null = null;
    let optionsHoldFired = false;
    let activeDir: 'up' | 'down' | 'left' | 'right' | null = null;
    let dirPressedAt = 0;
    let lastRepeatAt = 0;

    const poll = (now: number) => {
      rafId = requestAnimationFrame(poll);
      if (disabled || !navigator.getGamepads) return;

      const pads = navigator.getGamepads();
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (!pad) {
        activeDir = null;
        prevConfirm = false;
        prevBack = false;
        prevReorder = false;
        guideDownSince = null;
        guideFiredForHold = false;
        optionsDownSince = null;
        optionsHoldFired = false;
        return;
      }

      const profile = detectPadProfile(pad.id);

      // Middle Guide / PS / Xbox / 8BitDo Home button (standard index 16)
      // Also supports Select+Start chord held together on 8-bit controllers
      const guidePressed =
        Boolean(pad.buttons[16]?.pressed) ||
        (Boolean(pad.buttons[8]?.pressed) && Boolean(pad.buttons[9]?.pressed));

      if (guidePressed) {
        if (guideDownSince === null) {
          guideDownSince = now;
          guideFiredForHold = false;
        } else if (!guideFiredForHold && now - guideDownSince >= GUIDE_HOLD_DURATION_MS) {
          guideFiredForHold = true;
          callbackRef.current('guideHold');
        }
      } else {
        guideDownSince = null;
        guideFiredForHold = false;
      }

      // Directional sources: Left Stick / 8-bit axes (0, 1) + D-pad (12..15) + HID POV Hat (axis 9)
      const rawX = pad.axes[0] ?? 0;
      const rawY = pad.axes[1] ?? 0;
      const axisX = Math.abs(rawX) >= STICK_DEADZONE ? rawX : 0;
      const axisY = Math.abs(rawY) >= STICK_DEADZONE ? rawY : 0;

      const dpadUp = Boolean(pad.buttons[12]?.pressed);
      const dpadDown = Boolean(pad.buttons[13]?.pressed);
      const dpadLeft = Boolean(pad.buttons[14]?.pressed);
      const dpadRight = Boolean(pad.buttons[15]?.pressed);
      const hatDir = readPovHatDirection(pad);

      let currentDir: 'up' | 'down' | 'left' | 'right' | null = hatDir;
      if (!currentDir) {
        if (dpadUp || (axisY < -STICK_DEADZONE && Math.abs(axisY) >= Math.abs(axisX))) {
          currentDir = 'up';
        } else if (dpadDown || (axisY > STICK_DEADZONE && Math.abs(axisY) >= Math.abs(axisX))) {
          currentDir = 'down';
        } else if (dpadLeft || axisX < -STICK_DEADZONE) {
          currentDir = 'left';
        } else if (dpadRight || axisX > STICK_DEADZONE) {
          currentDir = 'right';
        }
      }

      if (currentDir !== activeDir) {
        activeDir = currentDir;
        if (currentDir) {
          dirPressedAt = now;
          lastRepeatAt = now;
          callbackRef.current(currentDir);
        }
      } else if (currentDir) {
        const heldMs = now - dirPressedAt;
        if (heldMs >= REPEAT_INITIAL_DELAY_MS && now - lastRepeatAt >= REPEAT_INTERVAL_MS) {
          lastRepeatAt = now;
          callbackRef.current(currentDir);
        }
      }

      const btn0 = Boolean(pad.buttons[0]?.pressed);
      const btn1 = Boolean(pad.buttons[1]?.pressed);
      const btn2 = Boolean(pad.buttons[2]?.pressed);
      const btn3 = Boolean(pad.buttons[3]?.pressed);
      const btnSelect = Boolean(pad.buttons[8]?.pressed);
      const btnStart = Boolean(pad.buttons[9]?.pressed);

      const confirmPressed = profile.swapConfirmBack ? btn1 : btn0;
      const backPressed = profile.swapConfirmBack ? btn0 : btn1;
      const optionsPressed = btn3 || (pad.buttons.length <= 10 && btnSelect && !btnStart);
      const reorderPressed = btn2;

      if (confirmPressed && !prevConfirm) callbackRef.current('confirm');
      if (backPressed && !prevBack) callbackRef.current('back');
      if (reorderPressed && !prevReorder) callbackRef.current('reorder');

      // PS3/PSP-style Triangle / Y: tap opens Options, hold opens Icon Editor directly
      if (optionsPressed) {
        if (optionsDownSince === null) {
          optionsDownSince = now;
          optionsHoldFired = false;
        } else if (!optionsHoldFired && now - optionsDownSince >= GUIDE_HOLD_DURATION_MS) {
          optionsHoldFired = true;
          callbackRef.current('optionsHold');
        }
      } else if (optionsDownSince !== null) {
        if (!optionsHoldFired) {
          callbackRef.current('options');
        }
        optionsDownSince = null;
        optionsHoldFired = false;
      }

      prevConfirm = confirmPressed;
      prevBack = backPressed;
      prevReorder = reorderPressed;
    };

    rafId = requestAnimationFrame(poll);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', syncConnectedGamepad);
      window.removeEventListener('gamepaddisconnected', syncConnectedGamepad);
    };
  }, [disabled]);

  return connection;
}
