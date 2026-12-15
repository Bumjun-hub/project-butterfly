# 플랫폼 독립 엔진 경계

현재는 `catalog.ts`의 설계 어휘와 타입만 존재합니다. WorldState, RNG, tick, 계산기, 사건/행동 실행기는 아직 없습니다.

Phase 02부터 순수 TypeScript 함수와 직렬화 가능한 데이터로 엔진을 구축합니다. DOM/React/Next/Zustand/Three/Node.js를 참조하지 않습니다. `tsconfig.engine.json`은 `types: []`, ES 라이브러리만 사용하며 `npm run typecheck`에 포함됩니다. Biome과 구조 검사도 의존 경계를 확인합니다.

Simulation이 Stat, Resource, Event, Action, Trait, Condition을 조율하고 History/Branch가 Snapshot과 인과관계를 다루도록 발전시킵니다. 실제 책임이 생기기 전에 빈 모듈을 모두 만들지 않습니다. 세부 계획은 `docs/ARCHITECTURE.md`를 참고합니다.
