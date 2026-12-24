import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import AppHeader from '../components/AppHeader'
import { ScreenIcon } from '../components/icons'
import Logo from '../components/Logo'

const CREATE_PATH = '/new'

const SAMPLE_RESULTS = [
  { label: '환경', count: 10, percentage: 31, width: 100, leader: true },
  { label: '교육', count: 8, percentage: 25, width: 80 },
  { label: '건강', count: 7, percentage: 22, width: 70 },
  { label: '문화', count: 4, percentage: 13, width: 40 },
  { label: '여행', count: 3, percentage: 9, width: 30 },
]

const SAMPLE_SELECTED = '교육'

function LineIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

const QR_ICON = (
  <LineIcon>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" />
  </LineIcon>
)

const STEPS = [
  {
    title: '1. 질문 만들기',
    body: '질문과 선택지만 적으면 바로 시작해요.',
    icon: (
      <LineIcon>
        <path d="M4 20h4L19 9l-4-4L4 16v4z" />
        <path d="M13.5 6.5l4 4" />
      </LineIcon>
    ),
  },
  {
    title: '2. QR 띄우기',
    body: '화면에 QR과 참여 코드가 크게 떠요.\n참가자는 휴대폰으로 찍고 바로 들어와요.',
    icon: QR_ICON,
  },
  {
    title: '3. 결과 함께 보기',
    body: '실시간으로 결과가 보여요.\n마감하면 결과가 한 장으로 남아요.',
    icon: (
      <LineIcon>
        <path d="M12 3a9 9 0 1 0 9 9h-9z" />
        <path d="M15 3.5A9 9 0 0 1 20.5 9H15z" />
      </LineIcon>
    ),
  },
]

const FEATURES = [
  {
    title: '가입 없이 바로',
    body: '진행자도 참가자도 회원가입이 없어요.\n링크 하나로 시작해요.',
    icon: QR_ICON,
  },
  {
    title: '무기명은 진짜 무기명',
    body: '누가 무엇을 골랐는지 진행자도 알 수 없어요.',
    icon: (
      <LineIcon>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </LineIcon>
    ),
  },
  {
    title: '띄우기 좋은 화면',
    body: '프로젝터용 화면이 따로 있어요.\n결과를 보여 줄지는 진행자가 정해요.',
    icon: <ScreenIcon size={28} />,
  },
]

const primaryButton =
  'inline-flex h-13 items-center justify-center rounded-2xl bg-brand px-6.5 font-display text-white hover:bg-brand-hover'
const secondaryButton =
  'inline-flex h-13 items-center justify-center rounded-2xl border-[1.5px] border-line bg-white px-5.5 font-display text-brand hover:bg-track'

function ResultPreview() {
  return (
    <div className="flex min-w-0 flex-[0_1_320px] flex-col gap-4.5 rounded-3xl border-[1.5px] border-line bg-white p-7 shadow-[0_20px_48px_rgba(13,59,140,0.10)]">
      <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 font-display text-[13px] text-muted">
        <span>실시간 결과</span>
        <span>총 32표 · 01:24 남음</span>
      </div>
      <p className="font-display text-xl leading-snug">조별 과제 주제, 무엇으로 할까요?</p>
      <ul aria-label="조별 과제 주제 투표 결과 예시" className="flex flex-col gap-3.5">
        {SAMPLE_RESULTS.map((item) => (
          <li key={item.label} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between font-display text-[15px]">
              <span className="flex items-center gap-1.5">
                {item.label}
                {item.leader && (
                  <span className="rounded-full bg-brand px-1.5 py-[3px] text-[11px] leading-none text-white">
                    1위
                  </span>
                )}
              </span>
              <span>
                {item.count}표 · <span className="text-muted">{item.percentage}%</span>
              </span>
            </div>
            <div className="h-3.5 rounded-full bg-track">
              <div
                className={`h-full rounded-full ${item.leader ? 'bg-brand' : 'bg-accent'}`}
                style={{ width: `${item.width}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-muted">표가 들어오는 대로 바로 바뀌어요.</p>
    </div>
  )
}

function PhonePreview() {
  return (
    <div
      aria-hidden="true"
      className="mt-24 hidden w-50 flex-none flex-col gap-2.5 rounded-[32px] border-[7px] border-ink bg-white px-3.5 pt-5.5 pb-4 shadow-[0_20px_40px_rgba(15,30,61,0.18)] sm:flex"
    >
      <span className="inline-flex items-center gap-1 self-start rounded-full bg-track px-2 py-1 font-display text-[11px] leading-none text-brand">
        <svg
          width="11"
          height="11"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
        01:24 남음
      </span>
      <p className="font-display text-[15px] leading-snug">
        조별 과제 주제,
        <br />
        무엇으로 할까요?
      </p>
      <p className="text-xs text-muted">하나만 골라 주세요</p>
      {SAMPLE_RESULTS.map(({ label }) =>
        label === SAMPLE_SELECTED ? (
          <div
            key={label}
            className="flex h-11 items-center gap-2 rounded-xl border-2 border-brand bg-track px-3 font-display text-sm text-brand"
          >
            <span className="flex size-3.5 items-center justify-center rounded-full border-2 border-brand">
              <span className="size-1.5 rounded-full bg-brand" />
            </span>
            {label}
          </div>
        ) : (
          <div
            key={label}
            className="flex h-11 items-center gap-2 rounded-xl border-[1.5px] border-line bg-white px-3 text-sm"
          >
            <span className="size-3.5 rounded-full border-[1.5px] border-[#9DB6DA]" />
            {label}
          </div>
        ),
      )}
      <div className="flex h-10.5 items-center justify-center rounded-xl bg-brand font-display text-sm text-white">
        투표하기
      </div>
    </div>
  )
}

export default function LandingPage() {
  return (
    <div className="bg-white">
      <AppHeader>
        <nav className="flex items-center gap-6">
          <a href="#how" className="hidden text-[15px] text-muted hover:text-ink sm:inline">
            사용 방법
          </a>
          <Link
            to={CREATE_PATH}
            className="inline-flex h-11 items-center rounded-2xl border-[1.5px] border-line bg-white px-4.5 font-display text-[15px] text-brand hover:bg-track"
          >
            내 투표
          </Link>
          <Link
            to={CREATE_PATH}
            className="inline-flex h-11 items-center rounded-2xl bg-brand px-4.5 font-display text-[15px] text-white hover:bg-brand-hover"
          >
            투표 만들기
          </Link>
        </nav>
      </AppHeader>

      <main>
        <section className="bg-linear-to-b from-white to-tint pt-20 pb-22">
          <div className="mx-auto flex w-full max-w-280 flex-wrap items-center gap-14 px-6">
            <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-6">
              <span className="self-start rounded-full border-[1.5px] border-line bg-white px-3.5 py-2 font-display text-sm leading-none text-brand">
                강의·회의·모임 실시간 투표
              </span>
              <h1 className="font-display text-[40px] leading-tight tracking-tight sm:text-[52px]">
                손 들기보다 빠르게,
                <br />
                결과는 실시간으로
              </h1>
              <p className="text-[19px] leading-relaxed text-muted">
                가입 없이 QR 하나로 모두가 참여해요.
                <br />
                표가 들어오는 대로 결과가 바로 보여요.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link to={CREATE_PATH} className={primaryButton}>
                  무료로 투표 만들기
                </Link>
                <a href="#how" className={secondaryButton}>
                  어떻게 쓰나요?
                </a>
              </div>
            </div>
            <div className="flex min-w-0 flex-[1_1_480px] flex-wrap items-start justify-center gap-4.5">
              <ResultPreview />
              <PhonePreview />
            </div>
          </div>
        </section>

        <section id="how" className="scroll-mt-4 py-24">
          <div className="mx-auto flex w-full max-w-280 flex-col gap-10 px-6">
            <div className="flex flex-col items-center gap-3 text-center">
              <h2 className="font-display text-4xl tracking-tight">세 단계면 끝나요</h2>
              <p className="text-[17px] text-muted">발표 직전에 만들어도 충분해요.</p>
            </div>
            <ol className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
              {STEPS.map((step) => (
                <li
                  key={step.title}
                  className="flex flex-col gap-3.5 rounded-[20px] border-[1.5px] border-line bg-white p-7"
                >
                  <span className="flex h-13 w-13 items-center justify-center rounded-2xl bg-tint text-brand">
                    {step.icon}
                  </span>
                  <h3 className="font-display text-[19px]">{step.title}</h3>
                  <p className="text-[15px] leading-relaxed break-keep whitespace-pre-line text-muted">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-tint py-24">
          <div className="mx-auto flex w-full max-w-280 flex-col gap-10 px-6">
            <h2 className="text-center font-display text-4xl tracking-tight">
              현장에서 쓰기 좋게 만들었어요
            </h2>
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-x-12 gap-y-9">
              {FEATURES.map((feature) => (
                <li key={feature.title} className="flex items-start gap-4">
                  <span className="flex h-13 w-13 flex-none items-center justify-center rounded-2xl border-[1.5px] border-line bg-white text-brand">
                    {feature.icon}
                  </span>
                  <div className="flex flex-col gap-1.5">
                    <h3 className="font-display text-lg">{feature.title}</h3>
                    <p className="text-[15px] leading-relaxed break-keep whitespace-pre-line text-muted">
                      {feature.body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="py-24">
          <div className="mx-auto w-full max-w-280 px-6">
            <div className="flex flex-wrap items-center justify-between gap-8 rounded-[28px] bg-brand px-10 py-14">
              <div className="flex flex-[1_1_360px] flex-col gap-3">
                <h2 className="font-display text-[34px] leading-snug tracking-tight text-white">
                  다음 모임에서 의견 나눠 볼까요?
                </h2>
                <p className="text-[17px] text-[#D6E4F7]">가입 없이 지금 바로 시작할 수 있어요.</p>
              </div>
              <Link
                to={CREATE_PATH}
                className="inline-flex h-13 items-center justify-center rounded-2xl bg-white px-6.5 font-display text-brand hover:bg-track"
              >
                투표 만들기
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8">
        <div className="mx-auto flex w-full max-w-280 flex-wrap items-center justify-between gap-4 px-6">
          <Logo />
          <span className="text-sm text-muted">© 2026 choosecake</span>
        </div>
      </footer>
    </div>
  )
}
