import mqtt from "mqtt";

export type StatusImpressora =
  | { online: false; erro?: string }
  | {
      online: true;
      estado: string; // IDLE, PREPARE, RUNNING, PAUSE, FINISH, FAILED
      /** código da impressão: cada trabalho enviado tem o seu */
      tarefa: string;
      arquivo: string;
      progresso: number;
      restanteMin: number;
      camada: number;
      totalCamadas: number;
      bico: number;
      mesa: number;
      erro: number;
    };

/** Lê o status da impressora pela nuvem da Bambu (MQTT, só leitura). */
export function lerImpressora(): Promise<StatusImpressora> {
  const { BAMBU_TOKEN: token, BAMBU_UID: uid, BAMBU_SERIAL: serial } = process.env;
  if (!token || !uid || !serial) return Promise.resolve({ online: false, erro: "Impressora não configurada" });

  return new Promise((resolve) => {
    const cliente = mqtt.connect("mqtts://us.mqtt.bambulab.com:8883", {
      username: `u_${uid}`,
      password: token,
      connectTimeout: 6000,
      reconnectPeriod: 0,
    });
    const fim = (s: StatusImpressora) => {
      clearTimeout(limite);
      cliente.end(true);
      resolve(s);
    };
    const limite = setTimeout(() => fim({ online: false }), 9000);

    cliente.on("error", (e) =>
      fim({ online: false, erro: /auth|password|not authorized/i.test(e.message) ? "Token da Bambu expirou" : undefined }),
    );
    cliente.on("connect", () => {
      cliente.subscribe(`device/${serial}/report`, () => {
        cliente.publish(`device/${serial}/request`, JSON.stringify({ pushing: { sequence_id: "0", command: "pushall" } }));
      });
    });
    cliente.on("message", (_t, msg) => {
      let p: Record<string, unknown> | undefined;
      try {
        p = JSON.parse(msg.toString()).print;
      } catch {
        return;
      }
      // a resposta completa do pushall tem o gcode_state; mensagens parciais não
      if (!p || typeof p.gcode_state !== "string") return;
      const n = (v: unknown) => Number(v) || 0;
      const arquivo = String(p.subtask_name || p.gcode_file || "");
      fim({
        online: true,
        estado: p.gcode_state,
        // shortcut: sem a nuvem o código vem "0" e vale o nome do arquivo (repetir o mesmo arquivo não pergunta de novo)
        tarefa: n(p.task_id) ? String(p.task_id) : arquivo,
        arquivo,
        progresso: n(p.mc_percent),
        restanteMin: n(p.mc_remaining_time),
        camada: n(p.layer_num),
        totalCamadas: n(p.total_layer_num),
        bico: Math.round(n(p.nozzle_temper)),
        mesa: Math.round(n(p.bed_temper)),
        erro: n(p.print_error),
      });
    });
  });
}
