"use client";

import { useState } from "react";
import {
  Home,
  Users,
  ClipboardList,
  Gamepad2,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import Image from "next/image";

import logoImg from "@/app/images/Logo.png";
import { supabase } from "@/lib/supabase";

const items = [
  { name: "Dashboard", icon: Home },
  { name: "Grupos", icon: Users },
  { name: "Solicitudes", icon: ClipboardList },
  { name: "Juegos", icon: Gamepad2 },
];

interface SidebarProps {
  activeView: string;
  onNavigate: (view: string) => void;
}

export function Sidebar({
  activeView,
  onNavigate,
}: SidebarProps) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  const handleNavigate = (view: string) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  const navItems = (
    <nav className="space-y-2 flex-1">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeView === item.name;

        return (
          <button
            key={item.name}
            onClick={() => handleNavigate(item.name)}
            className={`
              flex
              w-full
              items-center
              gap-3
              rounded-2xl
              px-4
              py-3
              transition
              ${
                isActive
                  ? "bg-white/15 text-white"
                  : "text-white/70 hover:bg-white/10 hover:text-white"
              }
            `}
          >
            <Icon size={20} />
            {item.name}
          </button>
        );
      })}
    </nav>
  );

  const logoutButton = (
    <button
      onClick={handleLogout}
      className="
        flex
        w-full
        items-center
        gap-3
        rounded-2xl
        px-4
        py-3
        text-white/50
        transition
        hover:bg-white/10
        hover:text-white/80
      "
    >
      <LogOut size={20} />
      Cerrar sesión
    </button>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-white/5 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-xl">
            <Image src={logoImg} alt="Family Manager" fill sizes="32px" className="object-cover" />
          </div>
          <span className="text-base font-bold text-[#A8DADC]">Family Manager</span>
        </div>
        <button
          onClick={() => setMobileOpen(true)}
          className="rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/20"
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r border-white/10 bg-white/5 p-6 backdrop-blur-xl lg:flex">
        <div className="mb-10 flex items-center gap-3">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl">
            <Image src={logoImg} alt="Family Manager" fill sizes="44px" className="object-cover" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-[#A8DADC]">
              Family Manager
            </h2>

            <p className="mt-1 text-sm text-white/50">
              Nintendo Groups
            </p>
          </div>
        </div>

        {navItems}
        {logoutButton}
      </aside>

      {/* Mobile off-canvas drawer */}
      {mobileOpen && (
        <div className="lg:hidden">
          <div
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-white/10 bg-[#0d2530] p-6">
            <div className="mb-10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl">
                  <Image src={logoImg} alt="Family Manager" fill sizes="44px" className="object-cover" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#A8DADC]">
                    Family Manager
                  </h2>

                  <p className="mt-1 text-sm text-white/50">
                    Nintendo Groups
                  </p>
                </div>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="shrink-0 text-white/60 transition hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            {navItems}
            {logoutButton}
          </aside>
        </div>
      )}
    </>
  );
}
