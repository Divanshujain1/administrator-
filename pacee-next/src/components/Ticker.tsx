import Link from "next/link";

function TickerItems({ suffix }: { suffix: string }) {
  return (
    <>
      <span key={`a-${suffix}`}>
        DEMO · <b>LIVE</b> Football · Hinjewadi · 2 spots left
      </span>
      <span key={`b-${suffix}`}>DEMO · Badminton · Baner · 6/8 joined</span>
      <span key={`c-${suffix}`}>DEMO · Pickleball · Wakad · Saturday</span>
      <Link key={`d-${suffix}`} aria-label="View Padel Mixer event details" href="/padel-mixer">
        <b>EVENT</b> Padel Mixer · Sun 21 Sep · Baner
      </Link>
      <span key={`e-${suffix}`}>DEMO · 28 squads active this week</span>
    </>
  );
}

export default function Ticker() {
  return (
    <div className="ticker">
      <div className="ticker-track">
        <TickerItems suffix="1" />
        <TickerItems suffix="2" />
      </div>
    </div>
  );
}
