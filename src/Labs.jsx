import { useState } from "react";

const digitLabels = ["ASCII codes", "ADD → AL", "ADD → AF", "AAA → AH", "AAA → AL", "AAA → CF"];
const jumpLabels = ["Next IP", "Displacement", "Short reach", "Machine bytes"];
const busLabels = ["Wait states", "Read budget", "Full cycle"];
const jumpPresets = [
  ["Backward jump", "0120", "0110"],
  ["Out of range", "0600", "0581"],
  ["Wrap past FFFFh", "FFFC", "0001"],
];

function LabResults({ labels, values = [], Value = "span" }) {
  return (
    <div className="lab-result">
      {labels.map((label, index) => (
        <div className="lab-cell" key={label}>
          <span className="lab-label">{label}</span>
          <Value className="lab-value">{values[index] ?? "—"}</Value>
        </div>
      ))}
    </div>
  );
}

function hex(value, width = 2) {
  return value.toString(16).toUpperCase().padStart(width, "0");
}

function isDigit(value) {
  const number = Number(value);
  return value.trim() !== "" && Number.isInteger(number) && number >= 0 && number <= 9;
}

function showBcd(first, second) {
  if (!isDigit(first) || !isDigit(second)) {
    return { note: "Enter a whole digit from 0 to 9 in each box." };
  }

  const a = Number(first);
  const b = Number(second);
  const decimal = a + b;
  const asciiA = 0x30 + a;
  const asciiB = 0x30 + b;
  const sum = asciiA + asciiB;
  const low = sum & 0x0f;
  const af = decimal > 0x0f;
  const adjust = low > 9 || af;
  const adjustedLow = (sum + (adjust ? 6 : 0)) & 0x0f;

  let note;
  const addition = `${a} + ${b} = ${decimal}`;
  if (af) {
    note = `${addition}. The nibble already wrapped at 16, leaving ${low} and setting AF. AAA adds 6 to ${low}, leaves ${adjustedLow} in AL, and records one ten in AH.`;
  } else if (adjust) {
    note = `${addition}. The low nibble exceeds 9. Adding 6 and dropping the next bit gives ${decimal} + 6 − 16 = ${adjustedLow}. AH records the ten.`;
  } else {
    note = `${addition} fits in one decimal digit. AAA keeps that low nibble, clears AL’s high nibble, and leaves AH at zero.`;
  }

  return {
    values: [
      `${hex(asciiA)}h + ${hex(asciiB)}h`,
      `${hex(sum)}h`,
      af ? "1" : "0",
      adjust ? "01h" : "00h",
      `${hex(adjustedLow)}h`,
      adjust ? "1" : "0",
    ],
    note,
  };
}

function DigitField({ label, value, setValue }) {
  return (
    <label className="lab-field">
      {label}
      <input type="number" min="0" max="9" step="1" inputMode="numeric" required value={value}
        onChange={event => setValue(event.target.value)} />
    </label>
  );
}

export function DecimalLab() {
  const [first, setFirst] = useState("7");
  const [second, setSecond] = useState("8");
  const { values, note } = showBcd(first, second);

  return (
    <>
      <h3>Change either digit</h3>
      <div className="lab-fields">
        <DigitField label="First digit" value={first} setValue={setFirst} />
        <DigitField label="Second digit" value={second} setValue={setSecond} />
      </div>
      <LabResults labels={digitLabels} values={values} />
      <p className="note" aria-live="polite">{note}</p>
    </>
  );
}

function readHex(value) {
  const match = value.trim().match(/^(?:0x)?([0-9a-f]{1,4})(?:h)?$/i);
  return match ? Number.parseInt(match[1], 16) : null;
}

function showJump(origin, target) {
  if (origin === null || target === null) {
    return { note: "Enter one to four hex digits in each field. Examples are 0120, 0x0120, and 0120h." };
  }

  const nextIp = (origin + 2) & 0xffff;
  const rawDistance = target - nextIp;
  const displacement = ((rawDistance + 0x8000) & 0xffff) - 0x8000;
  const fits = displacement >= -128 && displacement <= 127;
  const signed = displacement < 0 ? `−${Math.abs(displacement)}` : `+${displacement}`;
  const nextAddress = `${hex(nextIp, 4)}h`;
  const wrapped = nextIp < origin || displacement !== rawDistance;
  const wrapNote = wrapped ? " The 16-bit offset wraps between FFFFh and 0000h within the same code segment." : "";

  return {
    values: [nextAddress, `${signed} bytes`, fits ? "Fits" : "Out of range", fits ? `EB ${hex(displacement & 0xff)}` : "—"],
    note: `The signed distance from ${nextAddress} to ${hex(target, 4)}h is ${signed}. The short range is −128 through +127 bytes.${wrapNote}`,
  };
}

function HexField({ label, value, setValue, invalid }) {
  return (
    <label className="lab-field">
      <span className="lab-label">{label}</span>
      <input type="text" autoComplete="off" spellCheck={false} autoCapitalize="characters" value={value}
        aria-invalid={invalid} onChange={event => setValue(event.target.value)} />
    </label>
  );
}

export function ControlLab() {
  const [currentIp, setCurrentIp] = useState("0120");
  const [targetIp, setTargetIp] = useState("0110");
  const origin = readHex(currentIp);
  const target = readHex(targetIp);
  const { values, note } = showJump(origin, target);

  return (
    <section className="lab">
      <h3>Try a short jump</h3>
      <p className="note">Change either hex address. A short JMP uses two bytes, so its displacement is measured from IP + 2.</p>
      <div className="lab-fields">
        <HexField label="Current IP (hex)" value={currentIp} setValue={setCurrentIp} invalid={origin === null} />
        <HexField label="Target IP (hex)" value={targetIp} setValue={setTargetIp} invalid={target === null} />
      </div>
      <div className="lab-fields">
        {jumpPresets.map(([label, current, destination]) => (
          <button type="button" key={label} onClick={() => {
            setCurrentIp(current);
            setTargetIp(destination);
          }}>{label}</button>
        ))}
      </div>
      <LabResults labels={jumpLabels} values={values} />
      <p className="note" aria-live="polite">{note}</p>
    </section>
  );
}

export function HardwareLab() {
  const [accessTime, setAccessTime] = useState(600);
  const period = 200;
  const baseWindow = 3 * period - 110 - 30;
  const waits = Math.max(0, Math.ceil((accessTime - baseWindow) / period));
  const readWindow = baseWindow + waits * period;
  const fullCycle = (4 + waits) * period;
  const states = ["T1", "T2", ...Array.from({ length: waits }, (_, index) => `Tw ${index + 1}`), "T3", "T4"];
  const shortfall = accessTime - (readWindow - period);
  const previous = waits === 2 ? "1 wait" : `${waits - 1} waits`;
  const note = waits
    ? `At ${previous}, the read budget falls ${shortfall} ns short. Add a 200 ns wait before T3 to reach ${readWindow} ns.`
    : "At 5 MHz, the read window is 3 × 200 − 110 − 30 = 460 ns. This memory fits, so T3 follows T2.";

  return (
    <section className="lab">
      <h3>Try a slower memory chip</h3>
      <p className="note">5 MHz clock · 200 ns per state · 460 ns read budget with no waits</p>
      <div className="lab-fields">
        <label className="lab-field">
          <span className="lab-label">Memory access time</span>
          <input type="range" min="200" max="1050" step="10" value={accessTime}
            aria-valuetext={`${accessTime} nanoseconds`} onChange={event => setAccessTime(Number(event.target.value))} />
          <span className="lab-value" aria-hidden="true">{accessTime} ns</span>
        </label>
      </div>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The timeline can overflow narrow screens. */}
      <section className="track-scroll" tabIndex={0} aria-label="Bus timeline">
        <div className="scene-cells timeline">
          {states.map(state => {
            const isWait = state.startsWith("Tw");
            return (
              <div key={state} className="scene-cell" data-tone={isWait ? "lime" : "cyan"}
                data-active={isWait ? "true" : undefined}>
                <span className="scene-cell-label">{state}</span>
                <span className="scene-cell-value">{period} ns</span>
              </div>
            );
          })}
        </div>
      </section>
      <LabResults labels={busLabels} values={[waits, `${readWindow} ns`, `${fullCycle} ns`]} Value="strong" />
      <p className="note" aria-live="polite">{note}</p>
    </section>
  );
}
