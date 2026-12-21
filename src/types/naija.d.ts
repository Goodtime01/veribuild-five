declare module 'naija-state-local-government' {
  const NaijaStates: {
    states: () => string[];
    lgas: (state: string) => { state: string; lgas: string[] };
  };
  export default NaijaStates;
}