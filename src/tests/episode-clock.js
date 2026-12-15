// Ускоряем только игровые часы. Уровни сами считают попадания, выдают награды и сохраняют результат.
module.exports.installClock = function installClock() {
  let now = 0, id = 0;
  const jobs = new Map(), reset = levelTime.reset.bind(levelTime);
  function add(fn, ms=0) {
    jobs.set(++id, {fn, at:now+ms});
    return id;
  }
  Object.assign(levelTime, {now:()=>now, delay:add, frame:add, cancel:i=>jobs.delete(i),
    reset(){ jobs.clear(); reset(); }});
  window.tick = ms => {
    now += ms;
    for (const [i, job] of [...jobs]) if (job.at <= now && jobs.delete(i)) job.fn(now);
  };
};
