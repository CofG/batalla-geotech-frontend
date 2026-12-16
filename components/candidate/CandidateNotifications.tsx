import React, { useEffect, useRef, useState } from 'react';
import { Bell, Check, Volume2, VolumeX } from 'lucide-react';
import { JobApplication, Vacancy } from '../../src/types/recruitment';
import { playTone } from '../../utils/webAudio';

interface CandidateNotification {
  id: string;
  title: string;
  message: string;
  createdAt: Date;
  isRead: boolean;
}

interface CandidateNotificationsProps {
  applications: JobApplication[];
  vacancies: Vacancy[];
}

const NOTIFICATION_LIMIT = 10;

export const CandidateNotifications: React.FC<CandidateNotificationsProps> = ({
  applications,
  vacancies,
}) => {
  const [notifications, setNotifications] = useState<CandidateNotification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const seenNotificationIds = useRef(new Set<string>());
  const simulatedNoticeCount = useRef(0);

  useEffect(() => {
    const incoming: Omit<CandidateNotification, 'createdAt' | 'isRead'>[] = [];

    applications.forEach((application) => {
      const vacancy = vacancies.find((item) => item.id === application.vacancyId);
      const vacancyTitle = vacancy?.title || 'la convocatoria';

      incoming.push({
        id: `status:${application.id}:${application.status}`,
        title: 'Estado de postulación',
        message: `Tu postulación para ${vacancyTitle} está en estado: ${application.status}.`,
      });

      if (application.status === 'Descartado' || !vacancy) return;

      const vacancyExams = vacancy.exams || [];
      const visibleExams =
        vacancy.examAccessMode === 'admin_enabled_only'
          ? vacancyExams.filter((exam) => exam.isEnabled !== false)
          : vacancyExams;
      const availableExams = visibleExams.filter(
        (exam) => !application.examSubmissions?.some((submission) => submission.examId === exam.id)
      );

      if (availableExams.length > 0) {
        incoming.push({
          id: `exams:${application.id}:${availableExams.map((exam) => exam.id).sort().join(',')}`,
          title: 'Evaluaciones disponibles',
          message: `Tienes ${availableExams.length} evaluación(es) disponible(s) para ${vacancyTitle}.`,
        });
      }
    });

    const newNotifications = incoming.filter((item) => !seenNotificationIds.current.has(item.id));
    if (newNotifications.length === 0) return;

    newNotifications.forEach((item) => seenNotificationIds.current.add(item.id));
    setNotifications((current) =>
      [
        ...newNotifications.map((item) => ({
          ...item,
          createdAt: new Date(),
          isRead: false,
        })),
        ...current,
      ].slice(0, NOTIFICATION_LIMIT)
    );
    if (soundEnabled) {
      playTone({ frequency: 740, durationSeconds: 0.14, volume: 0.08 });
    }
  }, [applications, vacancies, soundEnabled]);

  const unreadCount = notifications.filter((notification) => !notification.isRead).length;

  const markAsRead = (id: string) => {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id ? { ...notification, isRead: true } : notification
      )
    );
  };

  const addDemoNotification = () => {
    simulatedNoticeCount.current += 1;
    const notification: CandidateNotification = {
      id: `demo:${Date.now()}:${simulatedNoticeCount.current}`,
      title: 'Aviso de demostración',
      message: 'Este es un aviso de prueba de BATALLA GEOTECH.',
      createdAt: new Date(),
      isRead: false,
    };
    setNotifications((current) => [notification, ...current].slice(0, NOTIFICATION_LIMIT));
    if (soundEnabled) {
      playTone({ frequency: 740, durationSeconds: 0.14, volume: 0.08 });
    }
    setIsOpen(true);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={`Notificaciones${unreadCount ? `, ${unreadCount} sin leer` : ''}`}
        aria-expanded={isOpen}
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:text-[#D60000] hover:border-red-200 transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-[#D60000] text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-[#f7f7f7]">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          aria-label="Notificaciones recientes"
          className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <div>
              <h2 className="text-sm font-extrabold">Notificaciones</h2>
              <p className="text-[11px] text-slate-500">
                {unreadCount ? `${unreadCount} sin leer` : 'Todo al día'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNotifications((current) =>
                current.map((notification) => ({ ...notification, isRead: true }))
              )}
              disabled={unreadCount === 0}
              className="text-[11px] font-bold text-[#D60000] hover:underline disabled:text-slate-400 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
            >
              Marcar todas como leídas
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-500">
                Aún no tienes notificaciones.
              </p>
            ) : (
              notifications.map((notification) => (
                <button
                  type="button"
                  key={notification.id}
                  onClick={() => markAsRead(notification.id)}
                  className={`block w-full border-b border-slate-100 px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                    notification.isRead ? 'bg-white' : 'bg-red-50/60'
                  }`}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-slate-900">
                        {notification.title}
                      </span>
                      <span className="mt-1 block text-[11px] leading-relaxed text-slate-600">
                        {notification.message}
                      </span>
                      <span className="mt-1.5 block text-[10px] text-slate-400">
                        {notification.createdAt.toLocaleTimeString('es-PE', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </span>
                    {notification.isRead ? (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-label="Leída" />
                    ) : (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#D60000]" aria-label="Sin leer" />
                    )}
                  </span>
                </button>
              ))
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-3 py-2.5">
            <button
              type="button"
              onClick={addDemoNotification}
              className="rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#D60000] hover:bg-red-50 cursor-pointer"
            >
              Simular aviso
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((enabled) => !enabled)}
              aria-pressed={soundEnabled}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-white cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-[#D60000]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              {soundEnabled ? 'Silenciar' : 'Activar sonido'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
