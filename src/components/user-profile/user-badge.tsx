"use client";

import { useRef, useState, useEffect } from "react";
import Image from "next/image";
import { LogOut, UserRound, X } from "lucide-react";
import { auth } from "@eazo/sdk";
import { useEazo } from "@eazo/sdk/react";
import type { User } from "@eazo/sdk";

const GLASS = {
  background: 'rgba(255,255,255,0.07)',
  backdropFilter: 'blur(20px) saturate(160%)',
  WebkitBackdropFilter: 'blur(20px) saturate(160%)',
  border: '1px solid rgba(255,255,255,0.12)',
  boxShadow: '0 4px 16px rgba(0,0,0,0.35)',
} as const;

export function UserBadge() {
  const user    = useEazo((s) => s.auth.user);
  const loading = useEazo((s) => s.auth.loading);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  // ── 加载中 ────────────────────────────────
  if (loading) {
    return (
      <div className="flex h-8 items-center rounded-full px-3" style={GLASS}>
        <div className="size-3.5 animate-spin rounded-full border-2 border-white/20 border-t-white/60" />
      </div>
    );
  }

  // ── 未登录 ────────────────────────────────
  if (!user) {
    return (
      <button
        onClick={() => auth.login().catch(() => undefined)}
        className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-white/70 hover:text-white transition-colors"
        style={GLASS}
      >
        <UserRound size={13} className="text-violet-400" />
        登录
      </button>
    );
  }

  // ── 已登录 ────────────────────────────────
  return (
    <div ref={ref} className="relative">
      {/* 头像按钮 */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-full px-2 py-1 transition-colors hover:bg-white/10"
        style={GLASS}
      >
        <UserAvatar user={user} size={22} />
        <span className="text-xs text-white/65 max-w-[80px] truncate hidden sm:block">
          {user.name ?? user.email?.split('@')[0] ?? '用户'}
        </span>
      </button>

      {/* 下拉菜单 */}
      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-56 rounded-2xl overflow-hidden z-50"
          style={{
            background: 'rgba(15,10,32,0.92)',
            backdropFilter: 'blur(28px)',
            WebkitBackdropFilter: 'blur(28px)',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
          }}
        >
          {/* 用户信息 */}
          <div className="px-4 py-3 border-b border-white/8">
            <div className="flex items-center gap-2.5">
              <UserAvatar user={user} size={32} />
              <div className="min-w-0">
                <p className="text-sm font-medium text-white/90 truncate">
                  {user.name ?? '用户'}
                </p>
                {user.email && (
                  <p className="text-xs text-white/35 truncate">{user.email}</p>
                )}
              </div>
              <button
                onClick={() => setOpen(false)}
                className="ml-auto text-white/25 hover:text-white/60 transition-colors"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* 操作项 */}
          <div className="p-1.5">
            <button
              onClick={() => { auth.logout().catch(() => undefined); setOpen(false); }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-white/55 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut size={13} />
              退出登录
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── 头像组件 ──────────────────────────────────────
function UserAvatar({ user, size }: { user: User; size: number }) {
  if (user.avatarUrl) {
    return (
      <Image
        src={user.avatarUrl}
        alt={user.name ?? "avatar"}
        width={size} height={size}
        className="rounded-full object-cover flex-shrink-0"
        style={{ width: size, height: size }}
      />
    );
  }
  // 字母头像：渐变背景
  return (
    <div
      className="rounded-full flex items-center justify-center font-semibold text-white flex-shrink-0"
      style={{
        width: size, height: size,
        fontSize: size * 0.42,
        background: 'linear-gradient(135deg, #6d28d9, #8b5cf6)',
        boxShadow: '0 2px 8px rgba(109,40,217,0.4)',
      }}
    >
      {(user.name ?? user.email ?? '?')[0].toUpperCase()}
    </div>
  );
}
