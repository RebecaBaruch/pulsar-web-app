"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { FaBell } from "react-icons/fa";
import { toast } from "sonner";
import { RoutesUrls } from "@/utils/enum/routes-url";
import type { SpecialistNotificationItem } from "@/app/specialist-user/services/specialistNotificationMappers";
import {
  fetchSpecialistNotifications,
  fetchSpecialistUnreadNotificationCount,
  markAllSpecialistNotificationsRead,
  markSpecialistNotificationRead,
} from "@/app/specialist-user/services/specialistApi";

/** Acima do calendário (z-40), abaixo de drawers/modais (z-50+). */
const NOTIFICATION_PANEL_Z = 45;

function formatSessionWhen(notification: SpecialistNotificationItem): string {
  if (notification.sessionDate && notification.sessionTime) {
    const [year, month, day] = notification.sessionDate.split("-");
    if (year && month && day) {
      return `${day}/${month}/${year} às ${notification.sessionTime}`;
    }
  }
  return notification.message;
}

export default function NotificationBell() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [panelPosition, setPanelPosition] = useState<{
    top: number;
    right: number;
  } | null>(null);
  const [notifications, setNotifications] = useState<SpecialistNotificationItem[]>(
    [],
  );
  const [unreadCount, setUnreadCount] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const loadUnreadCount = useCallback(async () => {
    try {
      const count = await fetchSpecialistUnreadNotificationCount();
      setUnreadCount(count);
    } catch {
      // Mantém o último valor exibido no badge.
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const data = await fetchSpecialistNotifications();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      setLoadError(true);
      toast.error("Não foi possível carregar as notificações.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUnreadCount();
    void loadNotifications();
  }, [loadUnreadCount, loadNotifications]);

  const updatePanelPosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setPanelPosition({
      top: rect.bottom + 8,
      right: window.innerWidth - rect.right,
    });
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setPanelPosition(null);
      return;
    }

    void loadNotifications();
    updatePanelPosition();
    window.addEventListener("resize", updatePanelPosition);
    window.addEventListener("scroll", updatePanelPosition, true);

    return () => {
      window.removeEventListener("resize", updatePanelPosition);
      window.removeEventListener("scroll", updatePanelPosition, true);
    };
  }, [isOpen, loadNotifications, updatePanelPosition]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleMarkAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await markSpecialistNotificationRead(id);
      await loadUnreadCount();
    } catch {
      void loadNotifications();
      void loadUnreadCount();
    }
  };

  const handleNotificationClick = async (id: string) => {
    await handleMarkAsRead(id);
    setIsOpen(false);
    router.push(RoutesUrls.SPECIALIST_SCHEDULE);
  };

  const handleClearAll = async () => {
    const previous = notifications;
    const previousUnread = unreadCount;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    try {
      await markAllSpecialistNotificationsRead();
      await loadUnreadCount();
    } catch {
      setNotifications(previous);
      setUnreadCount(previousUnread);
      toast.error("Não foi possível limpar as notificações.");
    }
  };

  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const notifDate = new Date(date);
    const diffMs = now.getTime() - notifDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m atrás`;
    if (diffHours < 24) return `${diffHours}h atrás`;
    if (diffDays < 7) return `${diffDays}d atrás`;
    return notifDate.toLocaleDateString("pt-BR");
  };

  const panel =
    isOpen && panelPosition ? (
      <div
        ref={panelRef}
        role="dialog"
        aria-label="Notificações"
        className="fixed w-80 rounded-lg border border-gray-200 bg-white shadow-2xl"
        style={{
          top: panelPosition.top,
          right: panelPosition.right,
          zIndex: NOTIFICATION_PANEL_Z,
        }}
      >
        <div className="flex items-center justify-between border-b border-gray-100 p-4">
          <h3 className="text-lg font-semibold text-gray-800">Notificações</h3>
          {notifications.length > 0 && unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void handleClearAll()}
              className="cursor-pointer text-sm text-blue transition-colors hover:text-blue-dark"
            >
              Marcar todas como lidas
            </button>
          )}
        </div>

        <div className="max-h-96 overflow-y-auto">
          {loading && notifications.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p>Carregando notificações...</p>
            </div>
          ) : loadError && notifications.length === 0 ? (
            <div className="space-y-3 p-6 text-center">
              <p className="text-sm text-gray-600">
                Não foi possível carregar as notificações.
              </p>
              <button
                type="button"
                onClick={() => void loadNotifications()}
                className="text-sm font-medium text-blue hover:underline"
              >
                Tentar novamente
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p>Nenhuma notificação no momento</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {notifications.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    className={`w-full cursor-pointer p-4 text-left transition-colors active:bg-gray-200/70 ${
                      !notification.read
                        ? "bg-blue-50 hover:bg-blue-100/80"
                        : "bg-white hover:bg-gray-100"
                    }`}
                    onClick={() => void handleNotificationClick(notification.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">
                          {notification.title}
                        </h4>
                        <p className="mt-1 text-sm text-gray-600">
                          <span className="font-semibold">
                            {notification.clientName}
                          </span>{" "}
                          — {formatSessionWhen(notification)}
                        </p>
                        <p className="mt-2 text-xs text-gray-400">
                          {formatTimeAgo(notification.createdAt)}
                        </p>
                      </div>
                      {!notification.read && (
                        <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue" />
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    ) : null;

  return (
    <>
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          className="relative cursor-pointer rounded-full p-2 transition-colors duration-200 hover:bg-gray-100"
          aria-label={
            unreadCount > 0
              ? `Notificações, ${unreadCount} não lidas`
              : "Notificações"
          }
          aria-expanded={isOpen}
        >
          <FaBell className="text-lg text-gray-700 hover:text-blue" />
          {unreadCount > 0 && (
            <div className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </div>
          )}
        </button>
      </div>

      {typeof document !== "undefined" && panel
        ? createPortal(panel, document.body)
        : null}
    </>
  );
}