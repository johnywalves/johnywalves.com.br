import styled from "styled-components"

export const Wrapper = styled.section`
  max-width: 64rem;
  min-height: calc(100vh - 30rem);
  width: 100%;

  display: flex;
  flex-direction: column;
  gap: 1.5rem;

  margin: 0 auto;
  padding: 1rem;

  color: var(--texts);

  h1 {
    font-size: 2rem;
  }

  h2 {
    font-size: 1.25rem;
  }
`

export const Header = styled.header`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;

  p {
    opacity: 0.8;
  }
`

export const Countdown = styled.div`
  display: flex;
  gap: 1.5rem;

  padding: 0.75rem 1.25rem;
  border-radius: 0.5rem;
  background: var(--highlight);
  color: var(--white);

  div {
    display: flex;
    flex-direction: column;
    text-align: right;
  }

  strong {
    font-size: 1.75rem;
    color: var(--white);
  }

  small {
    font-size: 0.75rem;
    opacity: 0.85;
  }
`

export const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 1rem;
`

export const Panel = styled.article`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;

  padding: 1rem;
  border: 1px solid var(--highlight-semi);
  border-radius: 0.5rem;
  background: var(--background-semi);
  background: color-mix(in srgb, var(--highlight) 10%, var(--background));

  .chart {
    width: 100%;
  }

  .recharts-tooltip-wrapper {
    outline: none;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    font-size: 0.8rem;
    opacity: 0.8;
  }
`

export const GoalCard = styled(Panel)`
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--highlight) 24%, var(--background)),
    color-mix(in srgb, var(--highlight) 8%, var(--background))
  );
  h3 {
    font-size: 0.9rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    opacity: 0.8;
  }

  strong {
    font-size: 2.25rem;
    color: ${({ $color }) => $color};
  }

  strong small {
    font-size: 1rem;
    opacity: 0.7;
  }

  .range {
    display: flex;
    justify-content: space-between;
    font-size: 0.8rem;
    opacity: 0.8;
  }

  .note {
    font-size: 0.85rem;
  }
`

export const ProgressBar = styled.div`
  height: 0.6rem;
  border-radius: 1rem;
  background: var(--texts);
  background: color-mix(in srgb, var(--texts) 15%, transparent);
  overflow: hidden;

  span {
    display: block;
    height: 100%;
    width: ${({ $percent }) => $percent}%;
    border-radius: 1rem;
    background: ${({ $color }) => $color};
    transition: width 0.4s;
  }
`

export const Table = styled.div`
  overflow-x: auto;

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
  }

  th {
    background: color-mix(in srgb, var(--highlight) 22%, transparent);
  }

  th,
  td {
    padding: 0.5rem 0.75rem;
    text-align: right;
    border-bottom: 1px solid var(--highlight-semi);
  }

  th:first-child,
  td:first-child {
    text-align: left;
  }
`

export const Help = styled.p`
  font-size: 0.85rem;
  opacity: 0.8;

  code {
    padding: 0.1rem 0.3rem;
    border-radius: 0.25rem;
    background: var(--highlight-semi);
  }
`
