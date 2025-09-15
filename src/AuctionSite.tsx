import React, { useEffect, useMemo, useState } from "react";
import { ShoppingCart, Gavel, Timer, Plus, Trash2, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

// =====================================================
// Types
// =====================================================

type Bid = {
  id: string;
  bidder: string; // "You" or auto-bidder name
  amount: number;
  at: number; // timestamp
};

type AuctionStatus = "scheduled" | "active" | "ended" | "sold";

type AuctionItem = {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  startingPrice: number;
  buyItNow?: number;
  createdBy: string; // seller name
  startsAt: number; // timestamp (ms)
  endsAt: number; // timestamp (ms)
  bids: Bid[];
  status: AuctionStatus;
  winner?: string;
};

type CartItem = {
  id: string;
  title: string;
  price: number;
  imageUrl?: string;
};

type NextEvent = { type: "starts" | "ends"; at: number; item: AuctionItem } | null;

// =====================================================
// Utils
// =====================================================

const currency = (n: number) => n.toLocaleString(undefined, { style: "currency", currency: "USD" });
const uid = (p = "id") => `${p}_${Math.random().toString(36).slice(2, 9)}`;
const secondsLeft = (ms: number) => Math.max(0, Math.floor((ms - Date.now()) / 1000));
const prettyTime = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts = [h > 0 ? `${h}h` : null, m > 0 ? `${m}m` : h > 0 ? "0m" : null, `${sec}s`].filter(Boolean);
  return parts.join(" ");
};

const ONE_MIN = 60 * 1000; // fixed bidding time

function computeNextEvent(items: AuctionItem[]): NextEvent {
  const candidates: NextEvent[] = [];
  const now = Date.now();
  for (const it of items) {
    if (it.status === "scheduled" && it.startsAt > now) candidates.push({ type: "starts", at: it.startsAt, item: it });
    if (it.status === "active" && it.endsAt > now) candidates.push({ type: "ends", at: it.endsAt, item: it });
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => a.at - b.at);
  return candidates[0];
}

// =====================================================
// Demo seed data (single declaration of now0)
// =====================================================

const now0 = Date.now();
const demoItems: AuctionItem[] = [
  // Scheduled soon
  {
    id: uid("auc"),
    title: "ลาบูบู้ แท้ 100% จากโรงงาน",
    description: "ลาบูบู้ แท้ 100% ของเล่นนำเข้า.",
    imageUrl: "https://cdn.ennxo.com/uploads/products/640/d16d3c035b0e494ebe780179137a1637.jpg",
    startingPrice: 120,
    buyItNow: 350,
    createdBy: "Nut (Seller)",
    startsAt: now0 + 70_000,
    endsAt: now0 + 70_000 + ONE_MIN,
    bids: [],
    status: "scheduled",
  },
  // Active now
  {
    id: uid("auc"),
    title: "Bugs bunny figure",
    description: "Real Bugs bunny from mexico.",
    imageUrl: "https://fbi.cults3d.com/uploaders/16103625/illustration-file/1c4f10b4-c617-4d74-a4f1-5d28611e1d7c/1.jpg",
    startingPrice: 80,
    buyItNow: 220,
    createdBy: "ห้ะ (Seller)",
    startsAt: now0 - 35_000,
    endsAt: now0 - 35_000 + ONE_MIN,
    bids: [],
    status: now0 < now0 - 25_000 + ONE_MIN ? "active" : "ended",
  },
  // Active, ending very soon (to demo sniping)
  {
    id: uid("auc"),
    title: "ตุ๊กตาหมีเนย",
    description: "ใช่หรอ.",
    imageUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSREziNnUKWSqo3uILto9nmDrSYCbB7bwYa6Q&s",
    startingPrice: 60,
    buyItNow: 180,
    createdBy: "Chloe (Seller)",
    startsAt: now0 - 55_000,
    endsAt: now0 + 4_000, // ends in ~4s
    bids: [],
    status: "active",
  },
  // Scheduled later
  {
    id: uid("auc"),
    title: "F1 Real car",
    description: "High quality car with decomposeable material.",
    imageUrl: "https://image.made-in-china.com/202f0j00uvZTMjFaEkoV/F1-Car-Toy.webp",
    startingPrice: 100000,
    buyItNow: 1299000,
    createdBy: "Dana (Seller)",
    startsAt: now0 + 40_000,
    endsAt: now0 + 40_000 + ONE_MIN,
    bids: [],
    status: "scheduled",
  },
  // Already ended example
  {
    id: uid("auc"),
    title: "Smartwatch Series 7",
    description: "GPS + Cellular, sapphire glass, very good condition.",
    imageUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR7PpN2w0AVYR4TYpKVysVj9Ij3bbtLw36PGA&s",
    startingPrice: 140,
    buyItNow: 330,
    createdBy: "Evan (Seller)",
    startsAt: now0 - 5 * 60_000,
    endsAt: now0 - 4 * 60_000 + 10_000,
    bids: [
      { id: uid("bid"), bidder: "MaxBot", amount: 170, at: now0 - 4 * 60_000 },
      { id: uid("bid"), bidder: "You", amount: 185, at: now0 - 4 * 60_000 + 5_000 },
    ],
    status: "ended",
  },
];

// =====================================================
// Main Component
// =====================================================

export default function AuctionSite() {
  const [role, setRole] = useState<"buyer" | "seller">("buyer");
  const [items, setItems] = useState<AuctionItem[]>(demoItems);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [botsOn, setBotsOn] = useState(true);
  const [, setTick] = useState(Date.now());

  // Global tick for timers & banner
  useEffect(() => {
    const t = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Start scheduled auctions & end active ones
  useEffect(() => {
    const t = setInterval(() => {
      setItems((prev) => {
        const now = Date.now();
        return prev.map((it) => {
          if (it.status === "scheduled" && now >= it.startsAt) {
            return { ...it, status: "active", endsAt: it.startsAt + ONE_MIN };
          }
          if (it.status === "active" && now >= it.endsAt) {
            const top = it.bids.sort((a, b) => b.amount - a.amount)[0];
            const winner = top ? top.bidder : undefined;
            const final: AuctionItem = { ...it, status: winner ? "sold" : "ended", winner };
            if (winner === "You" && top) {
              setCart((c) =>
                c.find((x) => x.id === it.id)
                  ? c
                  : [...c, { id: it.id, title: it.title, price: top.amount, imageUrl: it.imageUrl }]
              );
            }
            return final;
          }
          return it;
        });
      });
    }, 500);
    return () => clearInterval(t);
  }, []);

  // Randomized market bot with sniping & rare Buy-It-Now
  // Randomized market bot with sniping & rare Buy-It-Now
useEffect(() => {
  if (!botsOn) return;
  const names = ["MaxBot", "NoraBot", "ZedBot", "IvyBot", "KaiBot", "MiraBot", "OttoBot"];

  let timer: number; // <-- type the timer for TS

  const act = () => {
    setItems((prev): AuctionItem[] => {
      const now = Date.now();
      const active = prev.filter((i) => i.status === "active" && i.endsAt > now);
      if (active.length === 0) return [...prev]; // return a new array to keep types happy

      // choose 1 (sometimes 2) random items to consider this tick
      const count = Math.min(active.length, Math.random() < 0.35 ? 2 : 1);
      const picks = [...active].sort(() => Math.random() - 0.5).slice(0, count);

      let mutated = false;
      const out: AuctionItem[] = prev.map((it) => {
        const target = picks.find((p) => p.id === it.id);
        if (!target) return it;

        const left = secondsLeft(it.endsAt);
        const highest = it.bids.length ? Math.max(...it.bids.map((b) => b.amount)) : it.startingPrice;
        const bin = it.buyItNow ?? Infinity;

        // Rare Buy-It-Now: only if price is close and random gate passes
        const nearBin = highest >= bin * 0.9; // within 10%
        if (it.buyItNow && nearBin && Math.random() < 0.02) { // ~2% rare BIN
          const bot = names[Math.floor(Math.random() * names.length)];
          mutated = true;
          return {
            ...it,
            status: "sold",
            winner: bot,
            bids: [...it.bids, { id: uid("bid"), bidder: bot, amount: it.buyItNow, at: Date.now() }],
          };
        }

        // Sniping & regular bidding probabilities
        let willBid = false;
        let incPct = 0.01 + Math.random() * 0.08; // default 1–9%
        if (left <= 1) {
          willBid = Math.random() < 0.9; // snipe pressure
          incPct = 0.06 + Math.random() * 0.12; // 6–18%
        } else if (left <= 5) {
          willBid = Math.random() < 0.55;
          incPct = 0.03 + Math.random() * 0.10; // 3–13%
        } else {
          willBid = Math.random() < 0.2 + Math.random() * 0.25; // 20–45%
        }
        if (!willBid) return it;

        const inc = Math.max(1, Math.ceil(highest * incPct));
        let next = highest + inc;

        // Never exceed Buy-It-Now unless rare BIN triggers; cap at BIN - 1
        if (it.buyItNow && next >= bin) {
          next = Math.max(highest + 1, bin - 1);
          if (next <= highest) return it; // nothing to do
        }

        const bidder = names[Math.floor(Math.random() * names.length)];
        mutated = true;
        return { ...it, bids: [...it.bids, { id: uid("bid"), bidder, amount: next, at: Date.now() }] };
      });

      return mutated ? out : [...prev]; // return a copy if unchanged
    });

    // jittered schedule (700–1200ms)
    timer = window.setTimeout(act, 700 + Math.floor(Math.random() * 500));
  };

  timer = window.setTimeout(act, 800);
  return () => window.clearTimeout(timer);
}, [botsOn]);


  const onPlaceBid = (id: string, amount: number) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id || it.status !== "active") return it;
        const highest = it.bids.length ? Math.max(...it.bids.map((b) => b.amount)) : it.startingPrice;
        if (amount <= highest || Number.isNaN(amount)) return it;
        return { ...it, bids: [...it.bids, { id: uid("bid"), bidder: "You", amount, at: Date.now() }] };
      })
    );
  };

  const onBuyNow = (id: string) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id || it.status !== "active" || !it.buyItNow) return it;
        setCart((c) =>
          c.find((x) => x.id === it.id)
            ? c
            : [...c, { id: it.id, title: it.title, price: it.buyItNow!, imageUrl: it.imageUrl }]
        );
        return {
          ...it,
          status: "sold",
          winner: "You",
          bids: [...it.bids, { id: uid("bid"), bidder: "You", amount: it.buyItNow!, at: Date.now() }],
        };
      })
    );
  };

  const onCreateFromSeller = (payload: Partial<AuctionItem> & { startsAtMs?: number }) => {
    const now = Date.now();
    let startMs = Number.isFinite(payload.startsAtMs as number)
      ? (payload.startsAtMs as number)
      : now + 1000; // default ~1s later
    if (Number.isNaN(startMs)) startMs = now + 1000;
    if (startMs < now + 1000) startMs = now + 1000; // clamp to near-future

    const status: AuctionStatus = startMs <= now ? "active" : "scheduled";
    const item: AuctionItem = {
      id: uid("auc"),
      title: payload.title?.trim() || "Untitled Item",
      description: payload.description?.trim() || "",
      imageUrl: payload.imageUrl?.trim() || undefined,
      startingPrice: payload.startingPrice ?? 1,
      buyItNow: payload.buyItNow ?? undefined,
      createdBy: "You (Seller)",
      startsAt: startMs,
      endsAt: startMs + ONE_MIN,
      bids: [],
      status,
    };
    setItems((prev) => [item, ...prev]);
  };

  const activeOrUpcoming = useMemo(
    () => items.filter((i) => i.status === "active" || i.status === "scheduled"),
    [items]
  );
  const finishedItems = useMemo(
    () => items.filter((i) => i.status === "ended" || i.status === "sold"),
    [items]
  );

  const totalCart = cart.reduce((sum, x) => sum + x.price, 0);
  const nextEvent = computeNextEvent(items);

  // -----------------------------
  // Runtime tests (kept lightweight, console-only)
  // -----------------------------
  useEffect(() => {
    try {
      console.groupCollapsed("SwiftBid tests");
      console.assert(ONE_MIN === 60_000, "ONE_MIN should be 60000");
      const t1 = prettyTime(61);
      console.assert(t1.includes("1m") && t1.includes("1s"), "prettyTime(61) should include m & s", t1);
      const p0 = prettyTime(5);
      console.assert(p0 === "5s", "prettyTime(5) -> 5s", p0);
      const ne = computeNextEvent(demoItems);
      console.assert(ne === null || ne.type === "starts" || ne.type === "ends", "nextEvent type");
      // Test: demo items present and timestamps look sane
      console.assert(Array.isArray(demoItems) && demoItems.length >= 4, "demoItems should contain seed data");
      console.assert(typeof now0 === "number" && now0 > 0, "now0 exists once and is numeric");
      console.groupEnd();
    } catch {}
  }, []);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      {/* Top Bar */}
      <div className="sticky top-0 z-50 border-b border-neutral-200 bg-white/80 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center gap-2">
          <Gavel className="h-6 w-6" />
          <div className="font-semibold tracking-tight">SwiftBid</div>
          <Badge className="ml-2" variant="secondary">Demo</Badge>
          <div className="ml-auto flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  {role === "buyer" ? "Buyer" : "Seller"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setRole("buyer")}>Buyer</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setRole("seller")}>Seller</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="ghost" className="gap-2" onClick={() => setBotsOn((b) => !b)}>
              <Badge variant={botsOn ? "default" : "secondary"}>{botsOn ? "Bots: On" : "Bots: Off"}</Badge>
            </Button>
            <CartPanel cart={cart} setCart={setCart} total={totalCart} />
          </div>
        </div>
        {/* Next Event banner */}
        <div className="border-t border-neutral-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-4 flex items-center gap-4">
            <Timer className="h-8 w-8" />
            {nextEvent ? (
              <div className="flex items-center gap-4">
                {nextEvent.item.imageUrl ? (
                  <img src={nextEvent.item.imageUrl} className="h-14 w-24 rounded-md object-cover" />
                ) : (
                  <div className="h-14 w-24 rounded-md bg-neutral-200" />
                )}
                <div className="leading-tight">
                  <div className="text-xs uppercase tracking-wide text-neutral-500">Next Event</div>
                  <div className="text-lg font-semibold">
                    {nextEvent.type === "starts" ? "Auction starts" : "Auction ends"} · {nextEvent.item.title}
                  </div>
                  <div className="text-sm text-neutral-600">
                    in <span className="font-medium">{prettyTime(secondsLeft(nextEvent.at))}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-neutral-600">No upcoming events</div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {role === "seller" && (
          <section className="lg:col-span-4">
            <SellerForm onCreate={onCreateFromSeller} />
          </section>
        )}
        <section className={role === "seller" ? "lg:col-span-8" : "lg:col-span-12"}>
          <Tabs defaultValue="active" className="w-full">
            <TabsList>
              <TabsTrigger value="active">Live & Upcoming</TabsTrigger>
              <TabsTrigger value="finished">Ended / Sold</TabsTrigger>
            </TabsList>

            <TabsContent value="active">
              {activeOrUpcoming.length === 0 ? (
                <EmptyState title="Nothing live or upcoming" subtitle="Create a listing or wait for new auctions." />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {activeOrUpcoming.map((item) => (
                    <AuctionCard key={item.id} item={item} role={role} onPlaceBid={onPlaceBid} onBuyNow={onBuyNow} />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="finished">
              {finishedItems.length === 0 ? (
                <EmptyState title="Nothing finished yet" subtitle="Auctions you’ve won will also appear in your cart." />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {finishedItems.map((item) => (
                    <FinishedCard key={item.id} item={item} />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-200 bg-white/60 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-6 text-sm text-neutral-500 flex items-center justify-between">
          <div>© {new Date().getFullYear()} SwiftBid — demo frontend</div>
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4" /> Real-time countdowns · Bid history
          </div>
        </div>
      </footer>
    </div>
  );
}

// =====================================================
// Components
// =====================================================

function AuctionCard({
  item,
  role,
  onPlaceBid,
  onBuyNow,
}: {
  item: AuctionItem;
  role: "buyer" | "seller";
  onPlaceBid: (id: string, amount: number) => void;
  onBuyNow: (id: string) => void;
}) {
  const highest = item.bids.length ? Math.max(...item.bids.map((b) => b.amount)) : item.startingPrice;
  const [bid, setBid] = useState<number>(highest + 1);
  const [, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const leftStart = secondsLeft(item.startsAt);
  const leftEnd = secondsLeft(item.endsAt);
  const isEndingSoon = item.status === "active" && leftEnd <= 15;

  useEffect(() => {
    setBid((prev) => Math.max(prev, highest + 1));
  }, [highest]);

  const placeBid = () => {
    if (item.status !== "active") return;
    const next = Math.max(bid, highest + 1);
    onPlaceBid(item.id, next);
  };

  const quick = (pct: number) => {
    const inc = Math.max(1, Math.ceil(highest * pct));
    setBid(highest + inc);
  };

  return (
    <Card className="overflow-hidden border-neutral-200">
      {item.imageUrl && (
        <div className="aspect-video overflow-hidden bg-neutral-100">
          <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
        </div>
      )}
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="leading-tight">{item.title}</CardTitle>
            <CardDescription>by {item.createdBy}</CardDescription>
          </div>
          <Badge
            variant={item.status === "active" ? (isEndingSoon ? "destructive" : "default") : "secondary"}
            className="shrink-0"
          >
            {item.status === "scheduled" && `Starts in ${prettyTime(leftStart)}`}
            {item.status === "active" && (isEndingSoon ? "Ending soon" : "Live")}
            {item.status === "ended" && "Ended"}
            {item.status === "sold" && "Sold"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-neutral-600 line-clamp-2">{item.description}</p>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            <div>
              <div className="text-sm text-neutral-500">Highest bid</div>
              <div className="text-lg font-semibold">{currency(highest)}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-neutral-500">
              {item.status === "active" ? "Time left" : item.status === "scheduled" ? "Starts in" : "Status"}
            </div>
            <div className={`font-semibold ${isEndingSoon ? "text-red-500" : ""}`}>
              {item.status === "active"
                ? prettyTime(leftEnd)
                : item.status === "scheduled"
                ? prettyTime(leftStart)
                : item.status}
            </div>
          </div>
        </div>

        <BidHistory bids={item.bids} />
      </CardContent>
      <CardFooter className="flex flex-col gap-3">
        {role === "buyer" && item.status === "active" && (
          <div className="w-full space-y-2">
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={Number.isNaN(bid) ? "" : bid}
                onChange={(e) => setBid(parseFloat(e.target.value || "0"))}
              />
              <Button className="gap-2" onClick={placeBid}>
                <Gavel className="h-4 w-4" /> Place bid
              </Button>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span>Quick raise:</span>
              <Button variant="secondary" size="sm" onClick={() => quick(0.02)}>+2%</Button>
              <Button variant="secondary" size="sm" onClick={() => quick(0.05)}>+5%</Button>
              <Button variant="secondary" size="sm" onClick={() => quick(0.1)}>+10%</Button>
              {item.buyItNow && (
                <Button variant="outline" size="sm" className="ml-auto" onClick={() => onBuyNow(item.id)}>
                  Buy Now {currency(item.buyItNow)}
                </Button>
              )}
            </div>
          </div>
        )}
        {role === "seller" && (
          <div className="w-full text-sm text-neutral-500">
            {item.status === "scheduled" && `Starts at ${new Date(item.startsAt).toLocaleString("en-US")}`}
            {item.status === "active" && `Ends at ${new Date(item.endsAt).toLocaleString("en-US")}`}
            {(item.status === "ended" || item.status === "sold") && `Ended at ${new Date(item.endsAt).toLocaleString("en-US")}`}
          </div>
        )}
      </CardFooter>
    </Card>
  );
}

function FinishedCard({ item }: { item: AuctionItem }) {
  const highest = item.bids.length ? Math.max(...item.bids.map((b) => b.amount)) : item.startingPrice;
  return (
    <Card className="overflow-hidden border-neutral-200">
      {item.imageUrl && (
        <div className="aspect-video overflow-hidden bg-neutral-100">
          <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
        </div>
      )}
      <CardHeader>
        <CardTitle className="leading-tight">{item.title}</CardTitle>
        <CardDescription>Ended · {item.status === "sold" ? `Winner: ${item.winner}` : "No bids"}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between text-sm">
          <div>Final price</div>
          <div className="font-semibold">{item.status === "sold" ? currency(highest) : "—"}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function BidHistory({ bids }: { bids: Bid[] }) {
  if (!bids.length) {
    return <div className="text-sm text-neutral-500">No bids yet. Be the first!</div>;
  }
  const sorted = [...bids].sort((a, b) => b.at - a.at).slice(0, 4);
  return (
    <div className="space-y-1">
      {sorted.map((b) => (
        <div key={b.id} className="flex items-center justify-between text-sm">
          <div className="text-neutral-600">{b.bidder}</div>
          <div className="font-medium">{currency(b.amount)}</div>
        </div>
      ))}
      {bids.length > 4 && <div className="text-xs text-neutral-500">+{bids.length - 4} more bids</div>}
    </div>
  );
}

function SellerForm({
  onCreate,
}: {
  onCreate: (payload: Partial<AuctionItem> & { startsAtMs?: number }) => void;
}) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [img, setImg] = useState("");
  const [startPrice, setStartPrice] = useState(10);
  const [buyNow, setBuyNow] = useState<number | "">("");

  // English-only date & time selects (single line, every minute)
  const now = new Date();
  const [year, setYear] = useState<string>(String(now.getFullYear()));
  const [month, setMonth] = useState<string>(String(now.getMonth())); // 0-based
  const [day, setDay] = useState<string>(String(now.getDate()));
  const [hour, setHour] = useState<string>(String(now.getHours()).padStart(2, "0"));
  const [minute, setMinute] = useState<string>("00");

  const years = Array.from({ length: 5 }, (_, i) => String(now.getFullYear() + i));
  const months = [
    "January","February","March","April","May","June","July","August","September","October","November","December",
  ];
  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
  const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
  const daysInMonth = new Date(parseInt(year), parseInt(month) + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));

  // tiny test to ensure minutes granularity
  useEffect(() => {
    console.assert(minutes.length === 60, "minute picker should have 60 values");
  }, []);

  const submit = () => {
    if (!title.trim()) return;
    let startsAtMs: number | undefined = undefined;
    try {
      const d = new Date(
        parseInt(year),
        parseInt(month),
        parseInt(day),
        parseInt(hour),
        parseInt(minute),
        0,
        0
      );
      if (!Number.isNaN(d.getTime())) startsAtMs = d.getTime();
    } catch {}

    onCreate({
      title,
      description: desc,
      imageUrl: img,
      startingPrice: startPrice,
      buyItNow: buyNow === "" ? undefined : Number(buyNow),
      startsAtMs,
    });

    setTitle("");
    setDesc("");
    setImg("");
    setStartPrice(10);
    setBuyNow("");
    setYear(String(now.getFullYear()));
    setMonth(String(now.getMonth()));
    setDay(String(now.getDate()));
    setHour(String(now.getHours()).padStart(2, "0"));
    setMinute("00");
  };

  return (
    <Card className="border-neutral-200">
      <CardHeader>
        <CardTitle>Create a Listing</CardTitle>
        <CardDescription>Fixed 1-minute auctions. Choose exact start date & time (English UI).</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title">Item title</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Rare trading card" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="desc">Description</Label>
          <Textarea id="desc" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Key specs, condition, extras" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="img">Image URL (optional)</Label>
          <Input id="img" value={img} onChange={(e) => setImg(e.target.value)} placeholder="https://…" />
        </div>

        <div className="space-y-2">
          <Label>Start at (date & time)</Label>
          <div className="flex flex-nowrap items-center gap-2 overflow-x-auto">
            <select aria-label="Month" className="h-10 rounded-md border border-neutral-300 bg-white px-2 text-sm" value={month} onChange={(e) => setMonth(e.target.value)}>
              {months.map((m, i) => (
                <option key={m} value={String(i)}>{m}</option>
              ))}
            </select>
            <select aria-label="Day" className="h-10 rounded-md border border-neutral-300 bg-white px-2 text-sm" value={day} onChange={(e) => setDay(e.target.value)}>
              {days.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select aria-label="Year" className="h-10 rounded-md border border-neutral-300 bg-white px-2 text-sm" value={year} onChange={(e) => setYear(e.target.value)}>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            <span className="mx-1 text-neutral-400">@</span>
            <select aria-label="Hour" className="h-10 rounded-md border border-neutral-300 bg-white px-2 text-sm" value={hour} onChange={(e) => setHour(e.target.value)}>
              {hours.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
            <span className="text-neutral-500">:</span>
            <select aria-label="Minute" className="h-10 rounded-md border border-neutral-300 bg-white px-2 text-sm" value={minute} onChange={(e) => setMinute(e.target.value)}>
              {minutes.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <p className="text-xs text-neutral-500">Leave empty to start ~1s after you create it.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Starting price</Label>
            <Input type="number" value={startPrice} onChange={(e) => setStartPrice(parseFloat(e.target.value || "0"))} />
          </div>
          <div className="space-y-2">
            <Label>Buy It Now (optional)</Label>
            <Input type="number" value={buyNow} onChange={(e) => setBuyNow(e.target.value as any)} placeholder="leave blank" />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Duration</Label>
          <Input disabled value="1 minute (fixed)" />
        </div>
      </CardContent>
      <CardFooter>
        <Button className="w-full gap-2" onClick={submit}><Plus className="h-4 w-4" /> List Item</Button>
      </CardFooter>
    </Card>
  );
}

function EmptyState({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 p-8 text-center">
      <Gavel className="h-8 w-8 text-neutral-400" />
      <h3 className="mt-2 text-lg font-semibold">{title}</h3>
      {subtitle && <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>}
    </div>
  );
}

function CartPanel({
  cart,
  setCart,
  total,
}: {
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  total: number;
}) {
  const remove = (id: string) => setCart((c) => c.filter((x) => x.id !== id));
  const clear = () => setCart([]);

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="default" className="gap-2">
          <ShoppingCart className="h-4 w-4" /> Cart ({cart.length})
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[380px] sm:w-[420px]">
        <SheetHeader>
          <SheetTitle>Your Cart</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-4">
          {cart.length === 0 ? (
            <div className="text-sm text-neutral-500">Items you win or buy now will appear here.</div>
          ) : (
            <div className="space-y-3">
              {cart.map((it) => (
                <div key={it.id} className="flex items-center gap-3 rounded-xl border border-neutral-200 p-3">
                  {it.imageUrl ? (
                    <img src={it.imageUrl} className="h-16 w-16 rounded-lg object-cover" />
                  ) : (
                    <div className="h-16 w-16 rounded-lg bg-neutral-200" />
                  )}
                  <div className="flex-1">
                    <div className="font-medium leading-tight">{it.title}</div>
                    <div className="text-sm text-neutral-500">{currency(it.price)}</div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => remove(it.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Separator />
              <div className="flex items-center justify-between font-semibold">
                <div>Total</div>
                <div>{currency(total)}</div>
              </div>
              <Button className="w-full">Checkout</Button>
              <Button className="w-full" variant="secondary" onClick={clear}>Clear Cart</Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
