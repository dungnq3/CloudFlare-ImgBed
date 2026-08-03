import { checkDatabaseConfig as checkDbConfig } from './databaseAdapter.js';

export async function errorHandling(context) {
  return context.next();
}

export async function telemetryData(context) {
  return context.next();
}

export async function traceData(context, span, op, name) {
  // telemetry removed
}

// 检查数据库是否配置
export async function checkDatabaseConfig(context) {
  var env = context.env;

  var dbConfig = checkDbConfig(env);

  if (!dbConfig.configured) {
    return new Response(
      JSON.stringify({
        success: false,
        error: "Cơ sở dữ liệu chưa được cấu hình / Database not configured",
        message: "Vui lòng cấu hình KV storage (env.img_url) hoặc D1 database (env.img_d1). / Please configure KV storage (env.img_url) or D1 database (env.img_d1)."
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json"
        }
      }
    );
  }

  return await context.next();
}
