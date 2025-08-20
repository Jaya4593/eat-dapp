import React, { useState, useEffect, createContext, useContext } from "react";
import { Wallet, Plus, Shield, User, Coins, ArrowDownToLine, Loader2 } from "lucide-react";

// -------------------- Types --------------------
interface PetraWallet {
  connect(): Promise<{ address: string; publicKey: string }>;
  disconnect(): Promise<void>;
  isConnected(): Promise<boolean>;
  account(): Promise<{ address: string; publicKey: string }>;
  signAndSubmitTransaction(transaction: any): Promise<{ hash: string }>;
  signMessage(message: { message: string; nonce: string }): Promise<{ signature: string }>;
  network(): Promise<{ name: string; chainId: string; url: string }>;
}

interface WalletContextType {
  isConnected: boolean;
  account: { address: string; publicKey: string } | null;
  network: { name: string; chainId: string; url: string } | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  signTransaction: (transaction: any) => Promise<{ hash: string }>;
  signMessage: (message: string) => Promise<{ signature: string }>;
  isInstalled: boolean;
  isConnecting: boolean;
}

declare global {
  interface Window {
    aptos?: PetraWallet;
  }
}

// -------------------- Context --------------------
const WalletContext = createContext<WalletContextType | null>(null);

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) throw new Error("useWallet must be used within WalletProvider");
  return context;
};

// -------------------- Wallet Provider --------------------
const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [account, setAccount] = useState<{ address: string; publicKey: string } | null>(null);
  const [network, setNetwork] = useState<{ name: string; chainId: string; url: string } | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const checkPetra = () => {
      if (typeof window !== "undefined" && window.aptos) {
        setIsInstalled(true);
        checkConnection();
      } else {
        setIsInstalled(false);
      }
    };
    checkPetra();
    const timeout = setTimeout(checkPetra, 1000);
    return () => clearTimeout(timeout);
  }, []);

  const checkConnection = async () => {
    try {
      if (window.aptos) {
        const connected = await window.aptos.isConnected();
        if (connected) {
          const accountData = await window.aptos.account();
          const networkData = await window.aptos.network();
          setAccount(accountData);
          setNetwork(networkData);
          setIsConnected(true);
        }
      }
    } catch (e) {
      console.error("Error checking connection:", e);
    }
  };

  const connect = async () => {
    if (!window.aptos) {
      window.open("https://petra.app/", "_blank");
      throw new Error("Petra wallet not installed.");
    }
    setIsConnecting(true);
    try {
      await new Promise((res) => setTimeout(res, 2000)); // ⏳ Fake 2s loading
      const acc = await window.aptos.connect();
      const net = await window.aptos.network();
      setAccount(acc);
      setNetwork(net);
      setIsConnected(true);
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnect = async () => {
    if (window.aptos) await window.aptos.disconnect();
    setAccount(null);
    setNetwork(null);
    setIsConnected(false);
  };

  const signTransaction = async (tx: any) => {
    if (!window.aptos || !isConnected) throw new Error("Wallet not connected");
    return await window.aptos.signAndSubmitTransaction(tx);
  };

  const signMessage = async (msg: string) => {
    if (!window.aptos || !isConnected) throw new Error("Wallet not connected");
    return await window.aptos.signMessage({ message: msg, nonce: Date.now().toString() });
  };

  return (
    <WalletContext.Provider
      value={{
        isConnected,
        account,
        network,
        connect,
        disconnect,
        signTransaction,
        signMessage,
        isInstalled,
        isConnecting,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

// -------------------- Profile Section --------------------
const ProfileCard: React.FC = () => {
  const { account, isConnected, network } = useWallet();
  const [balance, setBalance] = useState<string>("0");

  useEffect(() => {
    const fetchBalance = async () => {
      if (account?.address) {
        try {
          const res = await fetch(
            `https://fullnode.mainnet.aptoslabs.com/v1/accounts/${account.address}/resource/0x1::coin::CoinStore<0x1::aptos_coin::AptosCoin>`
          );
          if (!res.ok) return;
          const data = await res.json();
          const raw = data.data.coin.value as string;
          setBalance((Number(raw) / 1e8).toFixed(4));
        } catch (err) {
          console.error("Failed to fetch balance", err);
        }
      }
    };
    fetchBalance();
  }, [account]);

  if (!isConnected || !account) return null;

  const shortAddr = account.address.slice(0, 6) + "..." + account.address.slice(-4);

  return (
    <div className="flex items-center gap-3 bg-secondary rounded-xl px-4 py-2 shadow-sm border">
      <div className="w-10 h-10 flex items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-purple-500 text-primary-foreground font-bold">
        {shortAddr.slice(2, 3).toUpperCase()}
      </div>
      <div>
        <div className="font-semibold text-primary">{shortAddr}</div>
        <div className="text-xs text-muted-foreground">
          {balance} APT {network && `• ${network.name}`}
        </div>
      </div>
    </div>
  );
};

// -------------------- Crypto Background Particles + Trading + P2P visuals --------------------
const CryptoBackground: React.FC = () => {
  // create arrays for particles/trading lines/stars
  const particles = Array.from({ length: 18 });
  const stars = Array.from({ length: 40 });
  const tradeLines = Array.from({ length: 6 });

  return (
    <div className="absolute inset-0 overflow-hidden z-0 pointer-events-none">
      {/* Embedded CSS for animations (kept inside component to avoid external files) */}
      <style>{`
        /* float used by particles */
        @keyframes float {
          0% { transform: translateY(0) translateX(0) rotate(0deg); opacity: 0.15;}
          50% { transform: translateY(-20px) translateX(8px) rotate(45deg); opacity: 0.25;}
          100% { transform: translateY(0) translateX(0) rotate(0deg); opacity: 0.15;}
        }
        @keyframes twinkle {
          0% { opacity: 0.05; transform: scale(0.9); }
          50% { opacity: 0.6; transform: scale(1.15); }
          100% { opacity: 0.05; transform: scale(0.9); }
        }
        @keyframes tradeMove {
          0% { transform: translateX(-110%); opacity: 0; }
          10% { opacity: 0.6; }
          50% { opacity: 1; transform: translateX(10%); }
          90% { opacity: 0.6; }
          100% { transform: translateX(110%); opacity: 0; }
        }
        .float { animation: float linear infinite; }
        .twinkle { animation: twinkle linear infinite; }
        .tradeLine { animation: tradeMove linear infinite; }
      `}</style>

      {/* soft gradient overlay for trading theme */}
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-blue-800/10 to-purple-900/5 mix-blend-screen" />

      {/* Crypto particles (floating blobs) */}
      {particles.map((_, i) => {
        const size = Math.random() * 14 + 6;
        const top = Math.random() * 100;
        const left = Math.random() * 100;
        const dur = Math.random() * 12 + 10;
        const delay = Math.random() * 6;
        return (
          <div
            key={`p-${i}`}
            className="absolute rounded-full opacity-20"
            style={{
              width: `${size}px`,
              height: `${size}px`,
              top: `${top}%`,
              left: `${left}%`,
              background: `linear-gradient(135deg, rgba(59,130,246,0.7), rgba(139,92,246,0.7))`,
              animationDuration: `${dur}s`,
              animationDelay: `${delay}s`,
              animationName: "float",
            }}
          />
        );
      })}

      {/* Stars (twinkling) */}
      {stars.map((_, i) => {
        const top = Math.random() * 100;
        const left = Math.random() * 100;
        const dur = Math.random() * 6 + 4;
        const delay = Math.random() * 6;
        const size = Math.random() * 3 + 1;
        return (
          <div
            key={`s-${i}`}
            className="absolute rounded-full bg-white twinkle"
            style={{
              width: `${size}px`,
              height: `${size}px`,
              top: `${top}%`,
              left: `${left}%`,
              opacity: 0.08,
              animationDuration: `${dur}s`,
              animationDelay: `${delay}s`,
            }}
          />
        );
      })}

      {/* Trading lines (simulate market movement / peer-to-peer lanes) */}
      {tradeLines.map((_, i) => {
        const top = 10 + i * 12;
        const height = 2 + (i % 2);
        const dur = 8 + i * 3;
        const delay = i * 1.2;
        return (
          <div
            key={`t-${i}`}
            className="absolute tradeLine"
            style={{
              top: `${top}%`,
              left: "-120%",
              width: "200%",
              height: `${height}px`,
              background:
                i % 2 === 0
                  ? "linear-gradient(90deg, rgba(59,130,246,0.0), rgba(59,130,246,0.18), rgba(59,130,246,0.0))"
                  : "linear-gradient(90deg, rgba(139,92,246,0.0), rgba(139,92,246,0.16), rgba(139,92,246,0.0))",
              filter: "blur(6px)",
              animationDuration: `${dur}s`,
              animationDelay: `${delay}s`,
            }}
          />
        );
      })}

      {/* subtle network nodes to hint peer-to-peer */}
      <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
        {/* lines connecting small nodes */}
        <g stroke="rgba(255,255,255,0.03)" strokeWidth="1">
          <line x1="5%" y1="80%" x2="25%" y2="60%" />
          <line x1="25%" y1="60%" x2="50%" y2="70%" />
          <line x1="50%" y1="70%" x2="75%" y2="50%" />
          <line x1="75%" y1="50%" x2="90%" y2="65%" />
        </g>
        <g fill="rgba(255,255,255,0.04)">
          <circle cx="5%" cy="80%" r="2" />
          <circle cx="25%" cy="60%" r="2.5" />
          <circle cx="50%" cy="70%" r="2" />
          <circle cx="75%" cy="50%" r="2.5" />
          <circle cx="90%" cy="65%" r="2" />
        </g>
      </svg>
    </div>
  );
};

// -------------------- 3D Animated Trading Card --------------------
const TradingCard3D: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="relative group perspective-1000 w-96 h-64">
      <div className="relative h-full w-full transition-all duration-500 transform-style-preserve-3d group-hover:rotate-y-180">
        {/* Front side with trading theme */}
        <div className="absolute backface-hidden w-full h-full bg-gradient-to-br from-blue-600/90 to-purple-600/90 rounded-xl shadow-2xl p-6 flex flex-col items-center justify-center border border-white/10 backdrop-blur-sm">
          <div className="absolute inset-0 bg-[url('https://assets.codepen.io/13471/sparkles.gif')] bg-cover opacity-10 rounded-xl" />
          <Wallet className="w-12 h-12 text-primary-foreground mb-4" />
          <h3 className="text-xl font-bold text-primary-foreground mb-2">Connect Wallet</h3>
          <p className="text-blue-200 text-center mb-6">Secure your transactions with Petra Wallet</p>
          {children}
        </div>
        {/* Back side with crypto stats */}
        <div className="absolute backface-hidden w-full h-full bg-gradient-to-br from-purple-600/90 to-blue-600/90 rounded-xl shadow-2xl p-6 flex flex-col items-center justify-center border border-white/10 backdrop-blur-sm transform rotate-y-180">
          <div className="absolute inset-0 bg-[url('https://assets.codepen.io/13471/dots.png')] bg-cover opacity-10 rounded-xl" />
          <div className="flex flex-col items-center">
            <Shield className="w-12 h-12 text-primary-foreground mb-4" />
            <h3 className="text-xl font-bold text-primary-foreground mb-2">Aptos Network</h3>
            <div className="grid grid-cols-2 gap-2 text-xs text-blue-200 mt-4">
              <div className="bg-blue-700/30 px-3 py-1 rounded">TPS: 10k+</div>
              <div className="bg-blue-700/30 px-3 py-1 rounded">Fee: {'<0.01$'}</div>
              <div className="bg-blue-700/30 px-3 py-1 rounded">Secure</div>
              <div className="bg-blue-700/30 px-3 py-1 rounded">Fast</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// -------------------- Explore / NFT UI --------------------
type NFTItem = {
  id: string;
  title: string;
  image: string;
  seller: string;
  priceApt: number;
  assetType: string;
  expiryTs?: number;
};

const mockNFTs: NFTItem[] = [
  {
    id: "nft-1",
    title: "Aptos OG #1",
    image: "https://placehold.co/300x200/6b46c1/fff.png?text=Aptos+OG+%231",
    seller: "0xaaaa1111bbbb2222cccc3333dddd4444",
    priceApt: 1.25,
    assetType: "NFT",
  },
  {
    id: "nft-2",
    title: "Aurora Clip",
    image: "https://placehold.co/300x200/3b82f6/fff.png?text=Aurora+Clip",
    seller: "0x1111aaaa2222bbbb3333cccc4444dddd",
    priceApt: 0.75,
    assetType: "NFT",
  },
  {
    id: "nft-3",
    title: "Pixel Sword",
    image: "https://placehold.co/300x200/06b6d4/fff.png?text=Pixel+Sword",
    seller: "0x9999aaaa8888bbbb7777cccc6666dddd",
    priceApt: 0.35,
    assetType: "Fungible-Asset",
  },
];

// -------------------- BUY / CREATE LISTING MODALS (unchanged) --------------------
const BuyModal: React.FC<{
  open: boolean;
  nft?: NFTItem | null;
  onClose: () => void;
  onConfirm: (nft: NFTItem) => Promise<void>;
}> = ({ open, nft, onClose, onConfirm }) => {
  if (!open || !nft) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-popover p-6 rounded-2xl w-96 shadow-2xl">
        <h3 className="text-lg font-semibold mb-3">Buy {nft.title}</h3>
        <img src={nft.image} alt={nft.title} className="w-full h-40 object-cover rounded-md mb-3" />
        <p className="text-sm mb-2">Asset: {nft.assetType}</p>
        <p className="text-sm mb-4" style={{ color: "#000000" }}>Price: {nft.priceApt} APT</p>
        <div className="flex gap-2">
          <button
            onClick={() => onConfirm(nft)}
            className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground py-2 rounded-lg"
          >
            Submit & Approve (Petra)
          </button>
          <button onClick={onClose} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

const CreateListingModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: { assetType: string; price: number; expiryTs?: number }) => Promise<void>;
}> = ({ open, onClose, onSubmit }) => {
  const [assetType, setAssetType] = useState("NFT");
  const [price, setPrice] = useState<string>("0.5");
  const [expiry, setExpiry] = useState<string>("");

  useEffect(() => {
    if (!open) {
      setAssetType("NFT");
      setPrice("0.5");
      setExpiry("");
    }
  }, [open]);

  if (!open) return null;

  const handle = async () => {
    const priceNum = Number(price) || 0;
    const expiryTs = expiry ? Math.floor(new Date(expiry).getTime() / 1000) : undefined;
    await onSubmit({ assetType, price: priceNum, expiryTs });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-popover p-6 rounded-2xl w-96 shadow-2xl">
        <h3 className="text-lg font-semibold mb-3">Create Listing</h3>
        <label className="block text-sm mb-1">Asset Type</label>
        <select value={assetType} onChange={(e) => setAssetType(e.target.value)} className="w-full mb-3 p-2 rounded border">
          <option value="NFT">NFT</option>
          <option value="Fungible-Asset">Fungible Asset</option>
          <option value="Token">Token</option>
        </select>
        <label className="block text-sm mb-1">Price (APT)</label>
        <input value={price} onChange={(e) => setPrice(e.target.value)} className="w-full mb-3 p-2 rounded border" />
        <label className="block text-sm mb-1">Expiry (optional)</label>
        <input type="datetime-local" value={expiry} onChange={(e) => setExpiry(e.target.value)} className="w-full mb-4 p-2 rounded border" />
        <div className="flex gap-2">
          <button onClick={handle} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg">Create</button>
          <button onClick={onClose} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg">Cancel</button>
        </div>
      </div>
    </div>
  );
};

// -------------------- TRADES PAGE --------------------
type TradeItem = {
  id: string;
  title: string;
  creator: string; // address
  assetType: string;
  amount: number; // quantity of asset (for fungible), or 1 for NFT
  priceApt: number;
  createdAt: number;
  filled?: boolean;
  expiryTs?: number;
};

const TradesPage: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { isConnected, account, signTransaction } = useWallet();
  const [trades, setTrades] = useState<TradeItem[]>([]);
  const [title, setTitle] = useState("");
  const [assetType, setAssetType] = useState("NFT");
  const [amount, setAmount] = useState<number>(1);
  const [price, setPrice] = useState<string>("0.5");
  const [expiry, setExpiry] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  // UI decorations and small animation styles are embedded below
  useEffect(() => {
    // seed with some demo trades for visual effect
    const seed: TradeItem[] = [
      {
        id: "trade-1",
        title: "OG Trade #1",
        creator: "0xaaaa1111bbbb2222cccc3333dddd4444",
        assetType: "NFT",
        amount: 1,
        priceApt: 1.2,
        createdAt: Date.now() - 1000 * 60 * 60,
      },
      {
        id: "trade-2",
        title: "Sword Swap",
        creator: "0x9999aaaa8888bbbb7777cccc6666dddd",
        assetType: "Fungible-Asset",
        amount: 100,
        priceApt: 0.02,
        createdAt: Date.now() - 1000 * 60 * 20,
      },
    ];
    setTrades(seed);
  }, []);

  const createTrade = async () => {
    if (!isConnected || !account) {
      alert("Connect your Petra wallet first.");
      return;
    }
    setSubmitting(true);
    try {
      const expiryTs = expiry ? Math.floor(new Date(expiry).getTime() / 1000) : 0;
      // Simulated marketplace create_trade call - replace with your module in production.
      const tx = {
        type: "entry_function_payload",
        function: "0x972bfdeb98b631614f5577b739e247d046a515c9cc77eecdeb02fca14e36ee8a::marketplace::create_trade",
        arguments: [
          account!.address,
          title || `${assetType} Trade`,
          assetType,
          amount.toString(),
          (Number(price) * 1e8).toString(),
          expiryTs.toString(),
        ],
        type_arguments: [],
      };
      const res = await signTransaction(tx);
      // On success show created trade in UI
      const newTrade: TradeItem = {
        id: `trade-${Date.now()}`,
        title: title || `${assetType} Trade`,
        creator: account!.address,
        assetType,
        amount,
        priceApt: Number(price),
        createdAt: Date.now(),
        expiryTs: expiryTs || undefined,
      };
      setTrades((prev) => [newTrade, ...prev]);
      // quick feedback
      alert(`Trade created and tx submitted: ${res.hash}`);
      // reset form
      setTitle("");
      setAssetType("NFT");
      setAmount(1);
      setPrice("0.5");
      setExpiry("");
    } catch (err) {
      console.error(err);
      alert("Failed to create trade or transaction rejected.");
    } finally {
      setSubmitting(false);
    }
  };

  const performTradeAction = async (trade: TradeItem, action: "buy" | "sell") => {
    if (!isConnected || !account) {
      alert("Connect your Petra wallet first.");
      return;
    }
    try {
      // For demo purposes we simulate a transfer: buyer pays price to creator when clicking "Buy".
      // For "Sell", we also simulate a transfer (could be reverse or escrow release in a real contract).
      const recipient = trade.creator;
      const amountToSend = (trade.priceApt * 1e8).toString();
      const tx = {
        type: "entry_function_payload",
        function: "0x1::coin::transfer",
        arguments: [recipient, amountToSend],
        type_arguments: ["0x1::aptos_coin::AptosCoin"],
      };
      const res = await signTransaction(tx);
      // mark trade as filled in UI (simple simulation)
      setTrades((prev) => prev.map((t) => (t.id === trade.id ? { ...t, filled: true } : t)));
      alert(`${action.toUpperCase()} tx submitted: ${res.hash}`);
    } catch (err) {
      console.error(err);
      alert("Transaction failed or was rejected by wallet.");
    }
  };

  return (
    <div className="min-h-screen relative overflow-auto p-6" style={{ backgroundColor: "#071027" }}>
      <CryptoBackground />

      <style>{`
        .trades-root { color: #e6eef8; }
        .floating-trade {
          background: linear-gradient(135deg, rgba(12,40,80,0.5), rgba(92,19,184,0.28));
          border-radius: 12px;
          box-shadow: 0 12px 40px rgba(0,0,0,0.6);
          backdrop-filter: blur(6px);
          transition: transform 220ms ease, box-shadow 220ms ease;
        }
        .floating-trade:hover { transform: translateY(-6px) scale(1.01); box-shadow: 0 28px 60px rgba(0,0,0,0.7); }
        .pulse {
          animation: pulse 2.5s infinite;
        }
        @keyframes pulse {
          0% { transform: scale(1); opacity: 0.95; }
          50% { transform: scale(1.02); opacity: 1; }
          100% { transform: scale(1); opacity: 0.95; }
        }
      `}</style>

      <div className="trades-root relative z-10">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg">Back</button>
            <h2 className="text-2xl font-bold">Peer-to-Peer Trades</h2>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Create a trade — it will prompt Petra for approval.</p>
          </div>
        </div>

        {/* Create form */}
        <div className="mb-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 floating-trade">
            <h3 className="text-lg font-semibold mb-3">Create Trade</h3>
            <div className="space-y-3">
              <input
                placeholder="Trade title (optional)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full p-2 rounded border bg-background text-primary"
              />
              <div className="flex gap-2">
                <select value={assetType} onChange={(e) => setAssetType(e.target.value)} className="flex-1 p-2 rounded border bg-background text-primary">
                  <option value="NFT">NFT</option>
                  <option value="Fungible-Asset">Fungible Asset</option>
                  <option value="Token">Token</option>
                </select>
                <input type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value) || 1)} className="w-28 p-2 rounded border bg-background text-primary" />
              </div>
              <input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price (APT)" className="w-full p-2 rounded border bg-background text-primary" />
              <input type="datetime-local" value={expiry} onChange={(e) => setExpiry(e.target.value)} className="w-full p-2 rounded border bg-background text-primary" />
              <div className="flex gap-2">
                <button
                  disabled={submitting}
                  onClick={createTrade}
                  className={`flex-1 py-2 rounded-lg text-white ${submitting ? "bg-blue-400" : "bg-blue-600 hover:bg-blue-700"}`}
                >
                  {submitting ? "Submitting..." : "Submit & Approve (Petra)"}
                </button>
                <button onClick={() => { setTitle(""); setAssetType("NFT"); setAmount(1); setPrice("0.5"); setExpiry(""); }} className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white">Cancel</button>
              </div>
            </div>
          </div>

          {/* Quick visual/trading summary card */}
          <div className="p-6 floating-trade pulse">
            <h3 className="text-lg font-semibold mb-3">Market Snapshot</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span>Active Trades</span><strong>{trades.length}</strong></div>
              <div className="flex justify-between"><span>Top Asset</span><strong>{trades[0]?.assetType || "—"}</strong></div>
              <div className="flex justify-between"><span>Avg Price (APT)</span><strong>{(trades.reduce((s, t) => s + t.priceApt, 0) / (trades.length || 1)).toFixed(4)}</strong></div>
            </div>
            <div className="mt-4">
              <button onClick={() => window.scrollTo({ top: 9999, behavior: "smooth" })} className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg">Jump to Trades</button>
            </div>
          </div>
        </div>

        {/* Trades list */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trades.map((t) => (
            <div key={t.id} className={`p-4 floating-trade ${t.filled ? "opacity-60" : ""}`}>
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold" style={{ color: "#e6eef8" }}>{t.title}</h4>
                  <div className="text-xs text-muted-foreground">By {t.creator.slice(0, 8)}...{t.creator.slice(-6)}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-muted-foreground">Type</div>
                  <div className="font-bold">{t.assetType}</div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">Amount</div>
                  <div className="font-semibold">{t.amount}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Price</div>
                  <div className="font-bold" style={{ color: "#000000" }}>{t.priceApt} APT</div>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  disabled={t.filled}
                  onClick={() => performTradeAction(t, "buy")}
                  className={`flex-1 py-2 rounded-lg text-white ${t.filled ? "bg-gray-500" : "bg-blue-600 hover:bg-blue-700"}`}
                >
                  Buy
                </button>
                <button
                  disabled={t.filled}
                  onClick={() => performTradeAction(t, "sell")}
                  className={`flex-1 py-2 rounded-lg text-white ${t.filled ? "bg-gray-500" : "bg-purple-600 hover:bg-purple-700"}`}
                >
                  Sell
                </button>
              </div>
              <div className="mt-3 text-xs text-muted-foreground">
                {t.filled ? "Filled" : `Created ${new Date(t.createdAt).toLocaleString()}`} {t.expiryTs ? ` • Expires ${new Date(t.expiryTs * 1000).toLocaleString()}` : ""}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// -------------------- Wallet Connect Button --------------------
const WalletConnectButton: React.FC = () => {
  const { isConnected, account, connect, disconnect, isInstalled, isConnecting, network } = useWallet();
  const [open, setOpen] = useState(false);

  if (!isInstalled) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-black to-gray-800 relative overflow-hidden">
        <CryptoBackground />
        <TradingCard3D>
          <button
            onClick={() => window.open("https://petra.app/", "_blank")}
            className="flex items-center gap-2 px-6 py-3 bg-orange-600 hover:bg-orange-700 text-primary-foreground rounded-xl shadow-lg hover:shadow-2xl transition-all hover:scale-105 z-10"
          >
            <Wallet className="w-5 h-5" /> Install Petra Wallet
          </button>
        </TradingCard3D>
      </div>
    );
  }

  if (isConnecting) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-900 via-black to-gray-800 relative overflow-hidden">
        <CryptoBackground />
        <TradingCard3D>
          <Loader2 className="w-12 h-12 animate-spin mb-4 text-primary-foreground z-10" />
          <p className="text-lg font-semibold text-primary-foreground z-10">Connecting to Petra Wallet...</p>
        </TradingCard3D>
      </div>
    );
  }

  if (isConnected && account) {
    return (
      <div className="relative">
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2 px-4 py-2 bg-secondary rounded-lg text-primary hover:bg-secondary/80 transition-colors"
        >
          <span>{account.address.slice(0, 6)}...{account.address.slice(-4)}</span>
          {network && (
            <span className="text-xs bg-green-200 px-2 py-1 rounded text-primary">{network.name}</span>
          )}
        </button>
        {open && (
          <div className="absolute right-0 mt-2 w-64 bg-popover border rounded-lg shadow-lg z-20 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 p-2 border-b">
              <p className="text-xs text-muted-foreground">Connected to {network?.name}</p>
            </div>
            <button
              onClick={async () => {
                await disconnect();
                setOpen(false);
              }}
              className="w-full px-4 py-2 text-left hover:bg-accent text-destructive flex items-center gap-2"
            >
              <Wallet className="w-4 h-4" />
              Disconnect
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-black to-gray-800 relative overflow-hidden">
      <CryptoBackground />
      <TradingCard3D>
        <button
          onClick={connect}
          className="flex items-center gap-2 px-6 py-3 bg-primary-foreground hover:bg-primary-foreground/90 text-primary rounded-xl shadow-lg hover:shadow-2xl transition-all hover:scale-105 font-bold z-10"
        >
          <Wallet className="w-5 h-5" />
          Connect Petra
        </button>
      </TradingCard3D>
    </div>
  );
};

// -------------------- TxModal (Deposit/Withdraw) --------------------
const TxModal: React.FC<{
  type: "deposit" | "withdraw";
  open: boolean;
  onClose: () => void;
}> = ({ type, open, onClose }) => {
  const { account, signTransaction } = useWallet();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");

  if (!open) return null;

  const handleSubmit = async () => {
    if (!account) return;
    try {
      const tx = {
        type: "entry_function_payload",
        function: "0x1::coin::transfer",
        arguments: [to, (Number(amount) * 1e8).toString()],
        type_arguments: ["0x1::aptos_coin::AptosCoin"],
      };
      const res = await signTransaction(tx);
      alert(`Transaction submitted: ${res.hash}`);
      onClose();
    } catch (err) {
      alert("Transaction failed");
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-50">
      <div className="bg-popover rounded-2xl shadow-2xl p-6 w-96 transform transition hover:scale-105 border relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://assets.codepen.io/13471/sparkles.gif')] bg-cover opacity-5" />
        <h2 className="text-xl font-bold mb-4 capitalize text-primary relative z-10">
          {type} APT
        </h2>
        <div className="space-y-3 relative z-10">
          <input
            type="text"
            placeholder="Wallet Address"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 bg-background text-primary focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <input
            type="number"
            placeholder="Amount (APT)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 bg-background text-primary focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            onClick={handleSubmit}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-2 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition flex items-center justify-center gap-2"
          >
            <Coins className="w-4 h-4" />
            Submit Transaction
          </button>
          <button
            onClick={onClose}
            className="w-full bg-secondary hover:bg-secondary/80 text-secondary-foreground py-2 rounded-xl transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

// -------------------- App --------------------
const App: React.FC = () => {
  const { isConnected } = useWallet();
  const [showCreate, setShowCreate] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [showExplore, setShowExplore] = useState(false);
  const [showTrades, setShowTrades] = useState(false);

  if (!isConnected) {
    return <WalletConnectButton />;
  }

  if (showExplore) {
    return <div><button onClick={() => setShowExplore(false)} className="m-4 px-3 py-2 bg-red-600 rounded text-white">Back</button><div><CryptoBackground /></div></div>;
  }

  if (showTrades) {
    return <TradesPage onClose={() => setShowTrades(false)} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-background shadow-sm sticky top-0 border-b z-10">
        <div className="max-w-7xl mx-auto px-4 flex justify-between items-center h-16">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setDepositOpen(true)}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-primary-foreground font-bold rounded-lg shadow-md hover:shadow-lg transition-all"
            >
              <Coins className="w-4 h-4 inline mr-1" /> Deposit
            </button>
            <button
              onClick={() => setWithdrawOpen(true)}
              className="px-4 py-2 bg-gradient-to-r from-pink-500 to-red-500 text-primary-foreground font-bold rounded-lg shadow-md hover:shadow-lg transition-all"
            >
              <ArrowDownToLine className="w-4 h-4 inline mr-1" /> Withdraw
            </button>
            <ProfileCard />
          </div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            EscrowMarket
          </h1>
          <WalletConnectButton />
        </div>
      </header>

      {/* Hero */}
      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-primary mb-6">
            Secure P2P Trading on{" "}
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Aptos
            </span>
          </h1>
          <p className="text-xl text-secondary-foreground mb-8">
            Trade NFTs and tokens with escrow protection. Connect your Petra wallet to get started.
          </p>
        </div>

        {/* Connected State */}
        {isConnected && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-card rounded-xl shadow-lg p-6 text-center border hover:shadow-xl transition-all">
                <Plus className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-primary">Create Listing</h3>
                <p className="text-muted-foreground text-sm mb-4">List your NFTs or tokens</p>
                <button
                  onClick={() => setShowCreate(true)}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-primary-foreground py-2 rounded-lg transition-colors"
                >
                  Create Now
                </button>
              </div>
              <div className="bg-card rounded-xl shadow-lg p-6 text-center border hover:shadow-xl transition-all">
                <Shield className="w-12 h-12 text-green-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-primary">Browse Listings</h3>
                <p className="text-muted-foreground text-sm mb-4">Explore NFTs and tokens</p>
                <button onClick={() => setShowExplore(true)} className="w-full bg-green-600 hover:bg-green-700 text-primary-foreground py-2 rounded-lg transition-colors">Explore</button>
              </div>
              <div className="bg-card rounded-xl shadow-lg p-6 text-center border hover:shadow-xl transition-all">
                <User className="w-12 h-12 text-purple-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-primary">My Trades</h3>
                <p className="text-muted-foreground text-sm mb-4">Manage your trades</p>
                <button onClick={() => setShowTrades(true)} className="w-full bg-purple-600 hover:bg-purple-700 text-primary-foreground py-2 rounded-lg transition-colors">View Trades</button>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="bg-background border-t mt-20 py-6 text-center text-secondary-foreground">
        &copy; 2024 EscrowMarket. Secure P2P Trading on Aptos.
      </footer>

      {/* Modals */}
      <TxModal type="deposit" open={depositOpen} onClose={() => setDepositOpen(false)} />
      <TxModal type="withdraw" open={withdrawOpen} onClose={() => setWithdrawOpen(false)} />

      {/* Create listing modal (re-uses CreateListingModal) */}
      {showCreate && (
        <CreateListingModal
          open={showCreate}
          onClose={() => setShowCreate(false)}
          onSubmit={async (payload) => {
            try {
              if (!window.aptos) {
                alert("Petra not installed.");
                return;
              }
              const tx = {
                type: "entry_function_payload",
                function: "0x972bfdeb98b631614f5577b739e247d046a515c9cc77eecdeb02fca14e36ee8a::marketplace::create_listing",
                arguments: [
                  window.aptos ? (await window.aptos.account()).address : "",
                  payload.assetType,
                  (payload.price * 1e8).toString(),
                  payload.expiryTs ? payload.expiryTs.toString() : "0",
                ],
                type_arguments: [],
              };
              const res = await window.aptos.signAndSubmitTransaction(tx);
              alert(`Create listing tx submitted: ${res.hash}`);
            } catch (err) {
              console.error(err);
              alert("Failed to submit listing tx.");
            } finally {
              setShowCreate(false);
            }
          }}
        />
      )}
    </div>
  );
};

// -------------------- Root with Provider --------------------
const AppWithProviders: React.FC = () => (
  <WalletProvider>
    <App />
  </WalletProvider>
);

export default AppWithProviders;
