import { Link } from 'react-router';
import { ChangePassword } from '../components/ChangePassword';
import { DeleteAccount } from '../components/DeleteAccount';
import { useAuth } from '../hooks/useAuth';
import { useLogout } from '../hooks/useLogout';
import { useScrollToHash } from '../hooks/useScrollToHash';
import { usePlan } from '../hooks/usePlan';
import { MiniRing } from '../components/progress/ScoreRing';
import { badgeById, badgeService } from '../services/badgeService';
import { readiness, takeSnapshot } from '../services/readinessService';
import { LessonRepository } from '../repositories/LessonRepository';
import { progressService } from '../services/progressService';
import { scenarioService } from '../services/scenarioService';
import { formatDate, formatDateTime } from '../utils/format';

export function AccountPage() {
  const { user, isAdmin } = useAuth();
  const handleLogout = useLogout();
  const { plan } = usePlan();
  useScrollToHash(); // „Schimb-o din Contul meu” (#parola)
  if (!user) return null;

  const score = readiness(takeSnapshot(user.id, plan)).total;
  const badges = badgeService.earned(user.id).slice(0, 4).flatMap((item) => badgeById(item.badgeId) ?? []);

  const rounds = scenarioService.recentRounds(user.id);
  const lessons = progressService.completedList(user.id).flatMap((progress) => {
    const lesson = LessonRepository.getLessonById(progress.lessonId);
    const category = lesson ? LessonRepository.getCategoryById(lesson.categoryId) : undefined;
    return lesson && category ? [{ lesson, category, progress }] : [];
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <header className="flex flex-col gap-4 rounded-3xl bg-navy-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between md:p-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-accent-400">Contul meu</p>
          <h1 className="mt-1 text-3xl font-bold">Salut, {user.name}!</h1>
          <p className="mt-1 text-navy-100">
            {user.email} · cont creat la {formatDate(user.createdAt)}
            {isAdmin && <span className="ml-2 rounded-full bg-accent-500 px-2 py-0.5 text-xs font-bold text-navy-950">Admin</span>}
          </p>
        </div>
        <button type="button" onClick={handleLogout}
          className="self-start rounded-xl border border-navy-500 px-5 py-2.5 font-semibold text-white hover:bg-navy-800 sm:self-center">
          Ieși din cont
        </button>
      </header>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section aria-labelledby="incercari-titlu" className="rounded-3xl border border-navy-100 bg-white p-5 shadow-sm">
          <h2 id="incercari-titlu" className="text-lg font-bold text-navy-900"><span aria-hidden="true">🎯 </span>Ultimele tale încercări</h2>
          {rounds.length > 0 ? (
            <ul className="mt-3 divide-y divide-navy-100">
              {rounds.map((round) => {
                const category = round.categoryId ? LessonRepository.getCategoryById(round.categoryId) : undefined;
                const perfect = round.correct === round.total;
                return (
                  <li key={round.id} className="flex items-center justify-between gap-3 py-3">
                    <span>
                      <span className="block font-medium text-navy-900">
                        {category ? `${category.icon} ${category.title}` : '🎲 Scenarii aleatorii'}
                      </span>
                      <span className="text-xs text-navy-500">{formatDateTime(round.finishedAt)}</span>
                    </span>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold ${perfect ? 'bg-emerald-100 text-emerald-800' : 'bg-navy-50 text-navy-800'}`}>
                      {round.correct} din {round.total}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-navy-700">Nicio rundă încă. Prima ta rundă apare aici imediat ce o termini.</p>
          )}
        </section>

        <section aria-labelledby="lectii-terminate-titlu" className="rounded-3xl border border-navy-100 bg-white p-5 shadow-sm">
          <h2 id="lectii-terminate-titlu" className="text-lg font-bold text-navy-900"><span aria-hidden="true">📖 </span>Lecții terminate</h2>
          {lessons.length > 0 ? (
            <ul className="mt-3 divide-y divide-navy-100">
              {lessons.map(({ lesson, category, progress }) => (
                <li key={lesson.id} className="py-3">
                  <Link to={`/categorii/${category.slug}/${lesson.slug}`} className="font-medium text-navy-900 hover:text-accent-700 hover:underline">
                    ✓ {lesson.title}
                  </Link>
                  <span className="block text-xs text-navy-500">{category.title} · {formatDate(progress.lastAttemptAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-navy-700">O lecție e terminată după ce verifici quiz-urile din toate capitolele.</p>
          )}
        </section>
      </div>

      <Link to="/plan" className="mt-10 flex items-center gap-4 rounded-3xl bg-gradient-to-br from-accent-500 to-accent-600 p-5 text-navy-950 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
        <span className="text-4xl" aria-hidden="true">🎒</span>
        <span className="flex-1">
          <span className="block text-lg font-bold">Planul meu de urgență</span>
          <span className="block text-sm font-medium">Contacte, puncte de întâlnire, rucsacul de urgență și „Casa mea”.</span>
        </span>
        <span className="font-bold" aria-hidden="true">→</span>
      </Link>

      <Link to="/progres" className="group mt-6 flex flex-col gap-4 rounded-3xl border border-navy-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-accent-400 hover:shadow-md sm:flex-row sm:items-center">
        <MiniRing value={score} />
        <span className="flex-1">
          <span className="block text-lg font-bold text-navy-900">Progresul meu</span>
          <span className="block text-sm text-navy-700">Scorul de pregătire, graficele, insignele și ce poți face mai departe.</span>
        </span>
        <span className="flex items-center gap-1" role="img" aria-label={badges.length ? `Ultimele insigne: ${badges.map((badge) => badge.title).join(', ')}` : 'Nicio insignă încă'}>
          {badges.length > 0
            ? badges.map((badge) => (
              <span key={badge.id} title={badge.title} aria-hidden="true"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-accent-400 to-accent-600 text-xl shadow-sm ring-2 ring-white">
                {badge.icon}
              </span>
            ))
            : <span className="text-sm font-medium text-navy-700" aria-hidden="true">🏅 Nicio insignă încă</span>}
        </span>
        <span className="hidden font-bold text-navy-700 group-hover:text-accent-700 sm:inline" aria-hidden="true">→</span>
      </Link>

      <Link to="/categorii" className="mt-8 inline-block rounded-xl bg-accent-700 px-5 py-3 font-semibold text-white hover:bg-accent-600">
        Începe să exersezi
      </Link>

      <ChangePassword />

      <DeleteAccount />
    </div>
  );
}
