import Link from "next/link";
import { PossibilityAtlas } from "@/components/PossibilityAtlas";
import { CIVILIZATION_AGES, CORE_STATS } from "@/engine/catalog";

export default function AboutPage() {
  return (
    <>
      <a className="skip-link" href="#main">
        본문으로 건너뛰기
      </a>
      <div className="site-shell">
        <header className="site-header">
          <a className="wordmark" href="#main" aria-label="PROJECT BUTTERFLY 홈">
            <span className="brand-symbol" aria-hidden="true">
              ⋈
            </span>
            <span>
              PROJECT <strong>BUTTERFLY</strong>
            </span>
          </a>
          <nav aria-label="주요 메뉴">
            <a href="#vision">세계의 규칙</a>
            <a href="#development">
              개발 현황{" "}
              <span className="nav-arrow" aria-hidden="true">
                ↗
              </span>
            </a>
          </nav>
        </header>

        <main id="main" tabIndex={-1}>
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-copy">
              <p className="eyebrow">
                <span className="status-dot" /> A CIVILIZATION OF POSSIBILITIES
              </p>
              <h1 id="hero-title">
                하나의 선택,
                <br />
                <em>무수한 세계.</em>
              </h1>
              <p className="hero-description">
                작은 정착지에서 시작된 하나의 결정.
                <br />그 여파는 시간을 건너, 전혀 다른 문명의 역사가 됩니다.
              </p>
              <Link className="text-link" href="/">
                플레이 시작{" "}
                <span className="link-arrow" aria-hidden="true">
                  ↗
                </span>
              </Link>
              <p className="release-note">브라우저에서 문명을 키우고 사건에 개입해 보세요.</p>
            </div>
            <PossibilityAtlas />
          </section>

          <section id="vision" className="vision-section" aria-labelledby="vision-title">
            <div className="section-heading">
              <p className="eyebrow">01 / THE WORLD</p>
              <h2 id="vision-title">숫자보다 깊은, 선택의 무게.</h2>
              <p>
                스탯은 적게. 상호작용은 복잡하게.
                <br />
                선택은 자유롭게. 결과는 다양하게.
              </p>
            </div>
            <div className="stat-catalog">
              {CORE_STATS.map((stat, index) => (
                <article key={stat.id}>
                  <span className="catalog-number">0{index + 1}</span>
                  <h3>{stat.label}</h3>
                  <p className="stat-name">{stat.name}</p>
                  <p className="stat-description">{stat.description}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="history-section" aria-labelledby="history-title">
            <div>
              <p className="eyebrow">02 / THE UNWRITTEN HISTORY</p>
              <h2 id="history-title">
                다른 선택은,
                <br />
                다른 역사가 되도록.
              </h2>
            </div>
            <div className="history-copy">
              <p>
                문명은 스스로 성장하고, 당신은 그 흐름에 개입합니다. 과거의 갈림길로 돌아가 새로운
                선택을 내리고, 평행세계에 남은 서로 다른 흔적을 비교하는 경험을 목표로 합니다.
              </p>
              <ol className="age-list" aria-label="문명 발전 단계">
                {CIVILIZATION_AGES.map((age) => (
                  <li key={age.id}>
                    <span>{age.label}</span>
                    <span className="age-name">{age.name}</span>
                  </li>
                ))}
              </ol>
              <p className="planned-note">
                연대기에서 평행세계를 만들고 두 세계의 선택과 결과를 비교할 수 있습니다.
              </p>
            </div>
          </section>

          <section
            id="development"
            className="development-section"
            aria-labelledby="development-title"
          >
            <p className="eyebrow">THE FIRST CHAPTER</p>
            <h2 id="development-title">아직 쓰이지 않은 역사를 위해.</h2>
            <p>
              농법을 연구하면 5년간 수확률이 오릅니다. 혁신기가 끝나도 학문을 사랑하는 전통은
              남습니다.
              <br />
              인구와 기술, 자연환경에 따라 달라지는 3D 섬을 둘러보세요. 브라우저나 파일에 세계를
              저장할 수 있습니다.
            </p>
            <span className="development-status">
              <span className="status-dot" /> PHASE 09 · 3D 섬 지도
            </span>
          </section>
        </main>

        <footer className="site-footer">
          <span>PROJECT BUTTERFLY</span>
          <span className="footer-slogan">One Choice. Endless Worlds.</span>
          <span className="footer-status">개발 중인 프로젝트</span>
        </footer>
      </div>
    </>
  );
}
