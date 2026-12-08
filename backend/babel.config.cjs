// Usado apenas pelo Jest (babel-jest) para transformar ESM -> CommonJS nos testes.
module.exports = {
  presets: [["@babel/preset-env", { targets: { node: "current" } }]],
};
