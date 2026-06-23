use serde::{Deserialize, Serialize};
use serde_json::json;
use sha2::{Digest, Sha256};
use wasm_bindgen::JsValue;
use worker::*;

const PASSWORD_SALT: &str = "shakhi-fixed-salt-v1";

#[derive(Debug, Deserialize, Serialize, Clone)]
struct UserRow {
    id: String,
    email: String,
    name: String,
    role: String,
    password_hash: String,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
struct AuthUser {
    id: String,
    email: String,
    name: String,
    role: String,
}

#[derive(Debug, Deserialize)]
struct LoginRequest { email: String, password: String }

#[derive(Debug, Deserialize)]
struct ChangePasswordRequest { old_password: String, new_password: String }

#[derive(Debug, Deserialize)]
struct SecureBasicRequest { old_password: String, full_name: String, phone: String }

#[derive(Debug, Deserialize)]
struct CreateTaskRequest { title: String, description: String, visibility: String }

#[derive(Debug, Deserialize)]
struct ChatRequest { message: String }

#[derive(Debug, Deserialize)]
struct ProfileRequest {
    full_name: String,
    phone: String,
    address: String,
    date_of_birth: String,
    education: String,
    skills: String,
    work_experience: String,
    emergency_contact: String,
    blood_group: String,
    medical_note: String,
}

#[derive(Debug, Deserialize)]
struct ProfileItemRequest { title: String, item_type: String, text_value: String }

#[derive(Debug, Deserialize, Serialize)]
struct CountRow { count: i64 }

#[derive(Debug, Deserialize, Serialize)]
struct UserCountRow { user_id: String, role: String, count: i64 }

#[derive(Debug, Deserialize, Serialize)]
struct TaskRow {
    id: String,
    creator_id: String,
    creator_name: String,
    assigned_to: String,
    assigned_name: String,
    title: String,
    description: String,
    visibility: String,
    status: String,
    cancelled_by: String,
    created_at: String,
    completed_at: String,
    cancelled_at: String,
    image_url: String,
}

#[derive(Debug, Deserialize, Serialize)]
struct ChatRow {
    id: String,
    sender_id: String,
    sender_name: String,
    message: String,
    created_at: String,
    file_name: String,
    file_type: String,
    has_file: i64,
}

#[derive(Debug, Deserialize, Serialize)]
struct NotificationRow { id: String, task_id: String, title: String, body: String, created_at: String }

#[derive(Debug, Deserialize, Serialize)]
struct ProfileRow {
    user_id: String,
    full_name: String,
    phone: String,
    address: String,
    date_of_birth: String,
    education: String,
    skills: String,
    work_experience: String,
    emergency_contact: String,
    blood_group: String,
    medical_note: String,
    photo_url: String,
    updated_at: String,
}

#[derive(Debug, Deserialize, Serialize)]
struct ProfileFileRow { id: String, user_id: String, file_name: String, file_type: String, file_url: String, created_at: String }

#[derive(Debug, Deserialize, Serialize)]
struct ProfileItemRow {
    id: String,
    user_id: String,
    title: String,
    item_type: String,
    text_value: String,
    file_name: String,
    file_url: String,
    created_at: String,
}

#[event(fetch, respond_with_errors)]
pub async fn main(req: Request, env: Env, _ctx: Context) -> Result<Response> {
    console_error_panic_hook::set_once();
    if req.method() == Method::Options { return cors(Response::empty()?); }
    let path = req.path();
    let method = req.method();

    if method == Method::Get && path == "/health" { return json_ok(json!({"ok": true, "app": "Shakhi API"})); }
    if method == Method::Get && path == "/public/stats" { return public_stats(env).await; }
    if method == Method::Get && path == "/public/tasks" { return public_tasks(env).await; }
    if method == Method::Get && path.starts_with("/files/public/") {
        let key = path.trim_start_matches("/files/public/").to_string();
        return public_r2_file(env, key).await;
    }
    if method == Method::Post && path == "/auth/login" { return login(req, env).await; }

    let user = auth_user(&req, &env).await?;

    if method == Method::Get && path == "/me" { return json_ok(json!({"user": user})); }
    if method == Method::Post && path == "/auth/change-password" { return change_password(req, env, user).await; }
    if method == Method::Get && path == "/dashboard" { return dashboard(env, user).await; }
    if method == Method::Get && path == "/tasks" { return list_tasks(req, env, user).await; }
    if method == Method::Post && path == "/tasks" { return create_task(req, env, user).await; }
    if method == Method::Post && path.starts_with("/tasks/") && path.ends_with("/request-complete") {
        let task_id = path.trim_start_matches("/tasks/").trim_end_matches("/request-complete");
        return request_complete(env, user, task_id.to_string()).await;
    }
    if method == Method::Post && path.starts_with("/tasks/") && path.ends_with("/accept") {
        let task_id = path.trim_start_matches("/tasks/").trim_end_matches("/accept");
        return accept_complete(env, user, task_id.to_string()).await;
    }
    if method == Method::Post && path.starts_with("/tasks/") && path.ends_with("/cancel") {
        let task_id = path.trim_start_matches("/tasks/").trim_end_matches("/cancel");
        return cancel_task(env, user, task_id.to_string()).await;
    }
    if method == Method::Post && path.starts_with("/tasks/") && path.ends_with("/retask") {
        let task_id = path.trim_start_matches("/tasks/").trim_end_matches("/retask");
        return retask(env, user, task_id.to_string()).await;
    }

    if method == Method::Get && path == "/chat" { return list_chat(env).await; }
    if method == Method::Post && path == "/chat" { return send_chat(req, env, user).await; }
    if method == Method::Post && path == "/files/chat-image" { return upload_chat_image(req, env, user).await; }
    if method == Method::Get && path.starts_with("/files/chat/") {
        let message_id = path.trim_start_matches("/files/chat/").to_string();
        return download_chat_file(env, user, message_id).await;
    }

    if method == Method::Get && path == "/notifications" { return list_notifications(env, user).await; }
    if method == Method::Post && path.starts_with("/notifications/") && path.ends_with("/hide") {
        let notification_id = path.trim_start_matches("/notifications/").trim_end_matches("/hide");
        return hide_notification(env, user, notification_id.to_string()).await;
    }

    if method == Method::Get && path == "/profile/me" { return profile(env, user.id.clone()).await; }
    if method == Method::Get && path == "/profile/partner" {
        let partner_id = partner_id(&env, &user.id).await?;
        return profile(env, partner_id).await;
    }
    if method == Method::Post && path == "/profile" { return update_profile(req, env, user).await; }
    if method == Method::Post && path == "/profile/basic" { return update_basic_secure(req, env, user).await; }
    if method == Method::Post && path == "/profile/items" { return add_profile_item(req, env, user).await; }
    if method == Method::Post && path == "/files/profile" { return upload_profile_file(req, env, user).await; }
    if method == Method::Post && path == "/files/profile-item" { return upload_profile_item(req, env, user).await; }
    if method == Method::Get && path.starts_with("/files/profile-item/") {
        let item_id = path.trim_start_matches("/files/profile-item/").to_string();
        return download_profile_item_file(env, user, item_id).await;
    }
    if method == Method::Get && path.starts_with("/files/profile/") {
        let file_id = path.trim_start_matches("/files/profile/").to_string();
        return download_profile_file(env, user, file_id).await;
    }
    if method == Method::Post && path == "/files/task-image" { return upload_task_image(req, env, user).await; }

    cors(Response::error("Route not found", 404)?)
}

fn cors(mut res: Response) -> Result<Response> {
    // Bearer-token API: raw tokens are not shared by browser across websites, and this allows localhost test + production domain.
    res.headers_mut().set("Access-Control-Allow-Origin", "*")?;
    res.headers_mut().set("Access-Control-Allow-Methods", "GET,POST,OPTIONS")?;
    res.headers_mut().set("Access-Control-Allow-Headers", "Content-Type,Authorization")?;
    res.headers_mut().set("Access-Control-Max-Age", "86400")?;
    Ok(res)
}
fn json_ok(value: serde_json::Value) -> Result<Response> { cors(Response::from_json(&value)?) }
fn json_error(message: &str, status: u16) -> Result<Response> {
    let mut res = Response::from_json(&json!({"ok": false, "error": message}))?;
    res = res.with_status(status);
    cors(res)
}
fn new_id(prefix: &str) -> String {
    let ms = js_sys::Date::now() as u64;
    let rand = (js_sys::Math::random() * 1_000_000_000.0) as u64;
    format!("{}_{}_{}", prefix, ms, rand)
}
fn hash_password(password: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(format!("{}:{}", password, PASSWORD_SALT));
    hex::encode(hasher.finalize())
}
fn db(env: &Env) -> Result<worker::d1::D1Database> { env.d1("DB") }

async fn auth_user(req: &Request, env: &Env) -> Result<AuthUser> {
    let auth = req.headers().get("Authorization")?.unwrap_or_default();
    let token = auth.trim_start_matches("Bearer ").trim().to_string();
    if token.is_empty() { return Err(Error::RustError("Missing token".to_string())); }
    let database = db(env)?;
    let row = database.prepare(
        "SELECT users.id, users.email, users.name, users.role
         FROM sessions JOIN users ON users.id = sessions.user_id
         WHERE sessions.token = ?1 AND sessions.expires_at > datetime('now')"
    ).bind(&[JsValue::from_str(&token)])?.first::<AuthUser>(None).await?;
    row.ok_or_else(|| Error::RustError("Invalid token".to_string()))
}

async fn partner_id(env: &Env, user_id: &str) -> Result<String> {
    let database = db(env)?;
    let row = database.prepare("SELECT id, email, name, role, password_hash FROM users WHERE id != ?1 LIMIT 1")
        .bind(&[JsValue::from_str(user_id)])?.first::<UserRow>(None).await?;
    Ok(row.ok_or_else(|| Error::RustError("Partner not found".to_string()))?.id)
}

async fn login(mut req: Request, env: Env) -> Result<Response> {
    let body = req.json::<LoginRequest>().await?;
    let email = body.email.trim().to_lowercase();
    let password_hash = hash_password(&body.password);
    let database = db(&env)?;
    let user = database.prepare("SELECT id, email, name, role, password_hash FROM users WHERE lower(email)=?1 AND password_hash=?2")
        .bind(&[JsValue::from_str(&email), JsValue::from_str(&password_hash)])?
        .first::<UserRow>(None).await?;
    let user = match user { Some(u) => u, None => return json_error("Email ba password vul", 401) };
    let token = new_id("sess");
    database.prepare("INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?1, ?2, datetime('now'), datetime('now', '+30 days'))")
        .bind(&[JsValue::from_str(&token), JsValue::from_str(&user.id)])?.run().await?;
    json_ok(json!({"ok": true, "token": token, "user": {"id": user.id, "email": user.email, "name": user.name, "role": user.role}}))
}

async fn change_password(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let body = req.json::<ChangePasswordRequest>().await?;
    if body.new_password.trim().len() < 6 { return json_error("New password minimum 6 character lagbe", 400); }
    let old_hash = hash_password(&body.old_password);
    let new_hash = hash_password(&body.new_password);
    let database = db(&env)?;
    let found = database.prepare("SELECT id, email, name, role, password_hash FROM users WHERE id=?1 AND password_hash=?2")
        .bind(&[JsValue::from_str(&user.id), JsValue::from_str(&old_hash)])?.first::<UserRow>(None).await?;
    if found.is_none() { return json_error("Old password vul", 400); }
    database.prepare("UPDATE users SET password_hash=?1, updated_at=datetime('now') WHERE id=?2")
        .bind(&[JsValue::from_str(&new_hash), JsValue::from_str(&user.id)])?.run().await?;
    json_ok(json!({"ok": true, "message": "Password change hoyeche"}))
}

async fn update_basic_secure(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let body = req.json::<SecureBasicRequest>().await?;
    let old_hash = hash_password(&body.old_password);
    let database = db(&env)?;
    let found = database.prepare("SELECT id, email, name, role, password_hash FROM users WHERE id=?1 AND password_hash=?2")
        .bind(&[JsValue::from_str(&user.id), JsValue::from_str(&old_hash)])?.first::<UserRow>(None).await?;
    if found.is_none() { return json_error("Password vul. Name/number edit hobe na", 400); }
    let full_name = body.full_name.trim();
    let phone = body.phone.trim();
    if full_name.is_empty() { return json_error("Name empty rakha jabe na", 400); }
    database.prepare("UPDATE users SET name=?1, updated_at=datetime('now') WHERE id=?2")
        .bind(&[JsValue::from_str(full_name), JsValue::from_str(&user.id)])?.run().await?;
    database.prepare("UPDATE profiles SET full_name=?1, phone=?2, updated_at=datetime('now') WHERE user_id=?3")
        .bind(&[JsValue::from_str(full_name), JsValue::from_str(phone), JsValue::from_str(&user.id)])?.run().await?;
    json_ok(json!({"ok": true}))
}

async fn public_stats(env: Env) -> Result<Response> {
    let database = db(&env)?;
    let rows = database.prepare(
        "SELECT users.id AS user_id, users.role AS role, COUNT(tasks.id) AS count
         FROM users LEFT JOIN tasks ON tasks.assigned_to = users.id AND tasks.status='completed' AND tasks.completed_at >= datetime('now', '-30 days')
         GROUP BY users.id, users.role"
    ).all().await?.results::<UserCountRow>()?;
    let highest = rows.iter().map(|r| r.count).max().unwrap_or(0) + 1;
    let husband_count = rows.iter().find(|r| r.role == "husband").map(|r| r.count).unwrap_or(0);
    let wife_count = rows.iter().find(|r| r.role == "wife").map(|r| r.count).unwrap_or(0);
    let total = first_count(&database, "SELECT COUNT(*) AS count FROM tasks", vec![]).await?;
    let completed = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE status='completed'", vec![]).await?;
    let success = if total <= 0 { 0 } else { ((completed as f64 / total as f64) * 100.0).ceil() as i64 };
    json_ok(json!({
        "love": {"husband": percent_by_divider(husband_count, highest), "wife": percent_by_divider(wife_count, highest), "husband_completed_30_days": husband_count, "wife_completed_30_days": wife_count},
        "success_percent": success.min(100), "total_tasks": total, "completed_tasks": completed
    }))
}
fn percent_by_divider(count: i64, divider: i64) -> i64 { if divider <= 0 { 0 } else { (((count as f64 * 100.0) / divider as f64).ceil() as i64).min(100) } }
async fn public_tasks(env: Env) -> Result<Response> {
    let database = db(&env)?;
    let tasks = database.prepare(task_select_sql("WHERE tasks.visibility='public'", "ORDER BY tasks.created_at DESC LIMIT 50")).all().await?.results::<TaskRow>()?;
    json_ok(json!({"tasks": tasks}))
}

async fn dashboard(env: Env, user: AuthUser) -> Result<Response> {
    let database = db(&env)?;
    let total_task = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE assigned_to=?1", vec![user.id.clone()]).await?;
    let total_complete = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE assigned_to=?1 AND status='completed'", vec![user.id.clone()]).await?;
    let this_month_task = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE assigned_to=?1 AND strftime('%Y-%m', created_at)=strftime('%Y-%m', 'now')", vec![user.id.clone()]).await?;
    let this_month_complete = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE assigned_to=?1 AND status='completed' AND strftime('%Y-%m', completed_at)=strftime('%Y-%m', 'now')", vec![user.id.clone()]).await?;
    let total_cancel_task = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE creator_id=?1 AND status='cancelled'", vec![user.id.clone()]).await?;
    let total_uncomplete = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE assigned_to=?1 AND status IN ('pending','completion_requested')", vec![user.id.clone()]).await?;
    let partner_total = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE creator_id=?1", vec![user.id.clone()]).await?;
    let partner_completed = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE creator_id=?1 AND status='completed'", vec![user.id.clone()]).await?;
    let my_success = if total_task <= 0 { 0 } else { ((total_complete as f64 / total_task as f64) * 100.0).ceil() as i64 };
    let partner_success = if partner_total <= 0 { 0 } else { ((partner_completed as f64 / partner_total as f64) * 100.0).ceil() as i64 };
    let latest = database.prepare(task_select_sql("WHERE tasks.assigned_to=?1 OR tasks.creator_id=?1", "ORDER BY tasks.created_at DESC LIMIT 12"))
        .bind(&[JsValue::from_str(&user.id)])?.all().await?.results::<TaskRow>()?;
    json_ok(json!({"stats": {"total_task": total_task, "total_complete": total_complete, "this_month_task": this_month_task, "this_month_complete": this_month_complete, "total_cancel_task": total_cancel_task, "total_uncomplete": total_uncomplete, "my_success": my_success.min(100), "partner_success": partner_success.min(100)}, "latest_tasks": latest}))
}

fn task_select_sql(where_sql: &str, tail_sql: &str) -> String {
    format!("SELECT tasks.id, tasks.creator_id, creator.name AS creator_name, tasks.assigned_to, assigned.name AS assigned_name, tasks.title, tasks.description, tasks.visibility, tasks.status, COALESCE(tasks.cancelled_by, '') AS cancelled_by, tasks.created_at, COALESCE(tasks.completed_at, '') AS completed_at, COALESCE(tasks.cancelled_at, '') AS cancelled_at, COALESCE((SELECT file_url FROM task_images WHERE task_images.task_id=tasks.id ORDER BY created_at DESC LIMIT 1), '') AS image_url FROM tasks JOIN users creator ON creator.id=tasks.creator_id JOIN users assigned ON assigned.id=tasks.assigned_to {} {}", where_sql, tail_sql)
}
async fn first_count(database: &worker::d1::D1Database, sql: &str, values: Vec<String>) -> Result<i64> {
    let js_values: Vec<JsValue> = values.iter().map(|v| JsValue::from_str(v)).collect();
    let stmt = if js_values.is_empty() { database.prepare(sql) } else { database.prepare(sql).bind(&js_values)? };
    let row = stmt.first::<CountRow>(None).await?;
    Ok(row.map(|r| r.count).unwrap_or(0))
}

async fn list_tasks(req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let url = req.url()?;
    let filter = url.query_pairs().find(|(k, _)| k == "filter").map(|(_, v)| v.to_string()).unwrap_or_else(|| "assigned".to_string());
    let database = db(&env)?;
    let (where_sql, bind): (String, Vec<String>) = match filter.as_str() {
        "created" | "partner" => ("WHERE tasks.creator_id=?1".to_string(), vec![user.id.clone()]),
        "my_cancelled" => ("WHERE tasks.cancelled_by=?1".to_string(), vec![user.id.clone()]),
        "partner_cancelled" => ("WHERE tasks.creator_id=?1 AND tasks.status='cancelled'".to_string(), vec![user.id.clone()]),
        "completed" => ("WHERE (tasks.assigned_to=?1 OR tasks.creator_id=?1) AND tasks.status='completed'".to_string(), vec![user.id.clone()]),
        "uncomplete" => ("WHERE (tasks.assigned_to=?1 OR tasks.creator_id=?1) AND tasks.status IN ('pending','completion_requested')".to_string(), vec![user.id.clone()]),
        "cancelled" => ("WHERE (tasks.assigned_to=?1 OR tasks.creator_id=?1) AND tasks.status='cancelled'".to_string(), vec![user.id.clone()]),
        "all" => ("WHERE tasks.assigned_to=?1 OR tasks.creator_id=?1".to_string(), vec![user.id.clone()]),
        "public" => ("WHERE tasks.visibility='public'".to_string(), vec![]),
        _ => ("WHERE tasks.assigned_to=?1".to_string(), vec![user.id.clone()]),
    };
    let stmt = database.prepare(task_select_sql(&where_sql, "ORDER BY tasks.created_at DESC LIMIT 200"));
    let tasks = if bind.is_empty() { stmt.all().await?.results::<TaskRow>()? } else {
        let vals: Vec<JsValue> = bind.iter().map(|v| JsValue::from_str(v)).collect();
        stmt.bind(&vals)?.all().await?.results::<TaskRow>()?
    };
    json_ok(json!({"tasks": tasks, "filter": filter}))
}

async fn create_task(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let body = req.json::<CreateTaskRequest>().await?;
    let title = body.title.trim().to_string();
    if title.is_empty() { return json_error("Task title lagbe", 400); }
    let visibility = if body.visibility == "public" { "public" } else { "private" };
    let assigned_to = partner_id(&env, &user.id).await?;
    let task_id = new_id("task");
    let database = db(&env)?;
    database.prepare("INSERT INTO tasks (id, creator_id, assigned_to, title, description, visibility, status, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'pending', datetime('now'))")
        .bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id), JsValue::from_str(&assigned_to), JsValue::from_str(&title), JsValue::from_str(&body.description), JsValue::from_str(visibility)])?.run().await?;
    json_ok(json!({"ok": true, "task_id": task_id}))
}

async fn request_complete(env: Env, user: AuthUser, task_id: String) -> Result<Response> {
    let database = db(&env)?;
    let task = database.prepare("SELECT creator_id AS id, '' AS email, '' AS name, '' AS role, '' AS password_hash FROM tasks WHERE id=?1 AND assigned_to=?2")
        .bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id)])?.first::<UserRow>(None).await?;
    if task.is_none() { return json_error("Ei task tomar assigned na", 403); }
    database.prepare("UPDATE tasks SET status='completion_requested' WHERE id=?1").bind(&[JsValue::from_str(&task_id)])?.run().await?;
    let creator_id = task.unwrap().id;
    let n_id = new_id("noti");
    database.prepare("INSERT INTO notifications (id, user_id, task_id, title, body, is_hidden, created_at) VALUES (?1, ?2, ?3, 'Task Complete Request', 'Partner task complete request dise. Accept korle completed hobe.', 0, datetime('now'))")
        .bind(&[JsValue::from_str(&n_id), JsValue::from_str(&creator_id), JsValue::from_str(&task_id)])?.run().await?;
    json_ok(json!({"ok": true}))
}
async fn accept_complete(env: Env, user: AuthUser, task_id: String) -> Result<Response> {
    let database = db(&env)?;
    let allowed = database.prepare("SELECT COUNT(*) AS count FROM tasks WHERE id=?1 AND creator_id=?2 AND status='completion_requested'")
        .bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id)])?.first::<CountRow>(None).await?.map(|r| r.count).unwrap_or(0);
    if allowed == 0 { return json_error("Accept korar permission nai", 403); }
    database.prepare("UPDATE tasks SET status='completed', completed_at=datetime('now') WHERE id=?1").bind(&[JsValue::from_str(&task_id)])?.run().await?;
    database.prepare("UPDATE notifications SET is_hidden=1 WHERE task_id=?1 AND user_id=?2").bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id)])?.run().await?;
    json_ok(json!({"ok": true}))
}
async fn cancel_task(env: Env, user: AuthUser, task_id: String) -> Result<Response> {
    let database = db(&env)?;
    let allowed = database.prepare("SELECT COUNT(*) AS count FROM tasks WHERE id=?1 AND assigned_to=?2 AND status IN ('pending','completion_requested')")
        .bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id)])?.first::<CountRow>(None).await?.map(|r| r.count).unwrap_or(0);
    if allowed == 0 { return json_error("Cancel korar permission nai", 403); }
    database.prepare("UPDATE tasks SET status='cancelled', cancelled_by=?1, cancelled_at=datetime('now') WHERE id=?2")
        .bind(&[JsValue::from_str(&user.id), JsValue::from_str(&task_id)])?.run().await?;
    json_ok(json!({"ok": true}))
}
async fn retask(env: Env, user: AuthUser, task_id: String) -> Result<Response> {
    let database = db(&env)?;
    let allowed = database.prepare("SELECT COUNT(*) AS count FROM tasks WHERE id=?1 AND creator_id=?2 AND status='cancelled'")
        .bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id)])?.first::<CountRow>(None).await?.map(|r| r.count).unwrap_or(0);
    if allowed == 0 { return json_error("Retask korar permission nai", 403); }
    database.prepare("UPDATE tasks SET status='pending', cancelled_by=NULL, cancelled_at=NULL WHERE id=?1").bind(&[JsValue::from_str(&task_id)])?.run().await?;
    json_ok(json!({"ok": true}))
}

async fn list_chat(env: Env) -> Result<Response> {
    let database = db(&env)?;
    let rows = database.prepare(
        "SELECT chat_messages.id, chat_messages.sender_id, users.name AS sender_name, chat_messages.message, chat_messages.created_at,
                COALESCE(chat_files.file_name, '') AS file_name, COALESCE(chat_files.file_type, '') AS file_type,
                CASE WHEN chat_files.message_id IS NULL THEN 0 ELSE 1 END AS has_file
         FROM chat_messages
         JOIN users ON users.id=chat_messages.sender_id
         LEFT JOIN chat_files ON chat_files.message_id=chat_messages.id
         ORDER BY chat_messages.created_at DESC LIMIT 100"
    ).all().await?.results::<ChatRow>()?;
    json_ok(json!({"messages": rows.into_iter().rev().collect::<Vec<_>>() }))
}
async fn send_chat(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let body = req.json::<ChatRequest>().await?;
    let message = body.message.trim().to_string();
    if message.is_empty() { return json_error("Message empty", 400); }
    let id = new_id("msg");
    let database = db(&env)?;
    database.prepare("INSERT INTO chat_messages (id, sender_id, message, created_at) VALUES (?1, ?2, ?3, datetime('now'))")
        .bind(&[JsValue::from_str(&id), JsValue::from_str(&user.id), JsValue::from_str(&message)])?.run().await?;
    json_ok(json!({"ok": true, "id": id}))
}
async fn upload_chat_image(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let form = req.form_data().await?;
    let file = match form.get("file") { Some(FormEntry::File(f)) => f, _ => return json_error("image file lagbe", 400) };
    let bytes = file.bytes().await?;
    let name = file.name();
    let key = format!("chat/{}/{}-{}", user.id, new_id("chatimg"), name);
    let bucket = env.bucket("PRIVATE_BUCKET")?;
    bucket.put(&key, bytes).execute().await?;
    let id = new_id("msg");
    let database = db(&env)?;
    database.prepare("INSERT INTO chat_messages (id, sender_id, message, created_at) VALUES (?1, ?2, '📷 Image', datetime('now'))")
        .bind(&[JsValue::from_str(&id), JsValue::from_str(&user.id)])?.run().await?;
    database.prepare("INSERT INTO chat_files (message_id, file_name, file_type, file_url, created_at) VALUES (?1, ?2, ?3, ?4, datetime('now'))")
        .bind(&[JsValue::from_str(&id), JsValue::from_str(&name), JsValue::from_str("image"), JsValue::from_str(&format!("private://{}", key))])?.run().await?;
    json_ok(json!({"ok": true, "id": id}))
}
async fn download_chat_file(env: Env, _user: AuthUser, message_id: String) -> Result<Response> {
    let database = db(&env)?;
    let file = database.prepare("SELECT message_id AS id, '' AS user_id, file_name, file_type, file_url, created_at FROM chat_files WHERE message_id=?1")
        .bind(&[JsValue::from_str(&message_id)])?.first::<ProfileFileRow>(None).await?;
    let file = match file { Some(f) => f, None => return json_error("Chat file paowa jai nai", 404) };
    private_r2_download(env, file.file_url, file.file_name).await
}

async fn list_notifications(env: Env, user: AuthUser) -> Result<Response> {
    let database = db(&env)?;
    let rows = database.prepare("SELECT id, task_id, title, body, created_at FROM notifications WHERE user_id=?1 AND is_hidden=0 ORDER BY created_at DESC LIMIT 100")
        .bind(&[JsValue::from_str(&user.id)])?.all().await?.results::<NotificationRow>()?;
    json_ok(json!({"notifications": rows}))
}
async fn hide_notification(env: Env, user: AuthUser, notification_id: String) -> Result<Response> {
    let database = db(&env)?;
    database.prepare("UPDATE notifications SET is_hidden=1 WHERE id=?1 AND user_id=?2")
        .bind(&[JsValue::from_str(&notification_id), JsValue::from_str(&user.id)])?.run().await?;
    json_ok(json!({"ok": true}))
}

async fn profile(env: Env, user_id: String) -> Result<Response> {
    let database = db(&env)?;
    let profile = database.prepare("SELECT user_id, full_name, phone, address, date_of_birth, education, skills, work_experience, emergency_contact, blood_group, medical_note, COALESCE(photo_url, '') AS photo_url, updated_at FROM profiles WHERE user_id=?1")
        .bind(&[JsValue::from_str(&user_id)])?.first::<ProfileRow>(None).await?;
    let files = database.prepare("SELECT id, user_id, file_name, file_type, file_url, created_at FROM profile_files WHERE user_id=?1 ORDER BY created_at DESC")
        .bind(&[JsValue::from_str(&user_id)])?.all().await?.results::<ProfileFileRow>()?;
    let items = database.prepare("SELECT id, user_id, title, item_type, text_value, file_name, file_url, created_at FROM profile_items WHERE user_id=?1 ORDER BY created_at DESC")
        .bind(&[JsValue::from_str(&user_id)])?.all().await?.results::<ProfileItemRow>()?;
    json_ok(json!({"profile": profile, "files": files, "items": items}))
}
async fn update_profile(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let body = req.json::<ProfileRequest>().await?;
    let database = db(&env)?;
    database.prepare("UPDATE profiles SET full_name=?1, phone=?2, address=?3, date_of_birth=?4, education=?5, skills=?6, work_experience=?7, emergency_contact=?8, blood_group=?9, medical_note=?10, updated_at=datetime('now') WHERE user_id=?11")
        .bind(&[JsValue::from_str(&body.full_name), JsValue::from_str(&body.phone), JsValue::from_str(&body.address), JsValue::from_str(&body.date_of_birth), JsValue::from_str(&body.education), JsValue::from_str(&body.skills), JsValue::from_str(&body.work_experience), JsValue::from_str(&body.emergency_contact), JsValue::from_str(&body.blood_group), JsValue::from_str(&body.medical_note), JsValue::from_str(&user.id)])?.run().await?;
    json_ok(json!({"ok": true}))
}
async fn add_profile_item(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let body = req.json::<ProfileItemRequest>().await?;
    let title = body.title.trim();
    let text_value = body.text_value.trim();
    if title.is_empty() { return json_error("Title lagbe", 400); }
    if text_value.is_empty() { return json_error("Text lagbe", 400); }
    let id = new_id("pitem");
    let item_type = if body.item_type == "text" { "text" } else { "text" };
    let database = db(&env)?;
    database.prepare("INSERT INTO profile_items (id, user_id, title, item_type, text_value, file_name, file_url, created_at) VALUES (?1, ?2, ?3, ?4, ?5, '', '', datetime('now'))")
        .bind(&[JsValue::from_str(&id), JsValue::from_str(&user.id), JsValue::from_str(title), JsValue::from_str(item_type), JsValue::from_str(text_value)])?.run().await?;
    json_ok(json!({"ok": true, "id": id}))
}
async fn upload_profile_item(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let form = req.form_data().await?;
    let title = match form.get("title") { Some(FormEntry::Field(v)) => v, _ => "Image".to_string() };
    let item_type = match form.get("item_type") { Some(FormEntry::Field(v)) => v, _ => "image".to_string() };
    let file = match form.get("file") { Some(FormEntry::File(f)) => f, _ => return json_error("file lagbe", 400) };
    let bytes = file.bytes().await?;
    let name = file.name();
    let clean_type = if item_type == "file" { "file" } else { "image" };
    let key = format!("profile-items/{}/{}-{}", user.id, new_id("pitemfile"), name);
    env.bucket("PRIVATE_BUCKET")?.put(&key, bytes).execute().await?;
    let id = new_id("pitem");
    let url = format!("private://{}", key);
    let database = db(&env)?;
    database.prepare("INSERT INTO profile_items (id, user_id, title, item_type, text_value, file_name, file_url, created_at) VALUES (?1, ?2, ?3, ?4, '', ?5, ?6, datetime('now'))")
        .bind(&[JsValue::from_str(&id), JsValue::from_str(&user.id), JsValue::from_str(title.trim()), JsValue::from_str(clean_type), JsValue::from_str(&name), JsValue::from_str(&url)])?.run().await?;
    json_ok(json!({"ok": true, "id": id}))
}
async fn upload_profile_file(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let form = req.form_data().await?;
    let file_type = match form.get("file_type") { Some(FormEntry::Field(v)) => v, _ => "medical".to_string() };
    let file = match form.get("file") { Some(FormEntry::File(f)) => f, _ => return json_error("file lagbe", 400) };
    let bytes = file.bytes().await?;
    let name = file.name();
    let key = format!("profile-files/{}/{}-{}", user.id, new_id("file"), name);
    env.bucket("PRIVATE_BUCKET")?.put(&key, bytes).execute().await?;
    let url = format!("private://{}", key);
    let id = new_id("profilefile");
    let database = db(&env)?;
    database.prepare("INSERT INTO profile_files (id, user_id, file_name, file_type, file_url, created_at) VALUES (?1, ?2, ?3, ?4, ?5, datetime('now'))")
        .bind(&[JsValue::from_str(&id), JsValue::from_str(&user.id), JsValue::from_str(&name), JsValue::from_str(&file_type), JsValue::from_str(&url)])?.run().await?;
    json_ok(json!({"ok": true, "file_url": url}))
}
async fn download_profile_file(env: Env, user: AuthUser, file_id: String) -> Result<Response> {
    let database = db(&env)?;
    let file = database.prepare("SELECT id, user_id, file_name, file_type, file_url, created_at FROM profile_files WHERE id=?1")
        .bind(&[JsValue::from_str(&file_id)])?.first::<ProfileFileRow>(None).await?;
    let file = match file { Some(f) => f, None => return json_error("File paowa jai nai", 404) };
    let partner = partner_id(&env, &user.id).await?;
    if file.user_id != user.id && file.user_id != partner { return json_error("Ei file dekhar permission nai", 403); }
    private_r2_download(env, file.file_url, file.file_name).await
}
async fn download_profile_item_file(env: Env, user: AuthUser, item_id: String) -> Result<Response> {
    let database = db(&env)?;
    let item = database.prepare("SELECT id, user_id, title, item_type, text_value, file_name, file_url, created_at FROM profile_items WHERE id=?1")
        .bind(&[JsValue::from_str(&item_id)])?.first::<ProfileItemRow>(None).await?;
    let item = match item { Some(i) => i, None => return json_error("Info file paowa jai nai", 404) };
    let partner = partner_id(&env, &user.id).await?;
    if item.user_id != user.id && item.user_id != partner { return json_error("Ei info dekhar permission nai", 403); }
    if item.file_url.is_empty() { return json_error("Ei item file na", 400); }
    private_r2_download(env, item.file_url, item.file_name).await
}
async fn private_r2_download(env: Env, private_url: String, file_name: String) -> Result<Response> {
    let key = private_url.trim_start_matches("private://").to_string();
    let object = env.bucket("PRIVATE_BUCKET")?.get(&key).execute().await?;
    let object = match object { Some(o) => o, None => return json_error("R2 file missing", 404) };
    let body = match object.body() { Some(b) => b, None => return json_error("File body empty", 404) };
    let bytes = body.bytes().await?;
    let mut res = Response::from_bytes(bytes)?;
    res.headers_mut().set("Content-Disposition", &format!("inline; filename=\"{}\"", file_name.replace('"', "")))?;
    cors(res)
}
async fn public_r2_file(env: Env, key: String) -> Result<Response> {
    let object = env.bucket("PUBLIC_BUCKET")?.get(&key).execute().await?;
    let object = match object { Some(o) => o, None => return json_error("Public file missing", 404) };
    let body = match object.body() { Some(b) => b, None => return json_error("Public file body empty", 404) };
    cors(Response::from_bytes(body.bytes().await?)?)
}
async fn upload_task_image(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let form = req.form_data().await?;
    let task_id = match form.get("task_id") { Some(FormEntry::Field(v)) => v, _ => return json_error("task_id lagbe", 400) };
    let file = match form.get("file") { Some(FormEntry::File(f)) => f, _ => return json_error("file lagbe", 400) };
    let database = db(&env)?;
    let allowed = database.prepare("SELECT COUNT(*) AS count FROM tasks WHERE id=?1 AND (creator_id=?2 OR assigned_to=?2)")
        .bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id)])?.first::<CountRow>(None).await?.map(|r| r.count).unwrap_or(0);
    if allowed == 0 { return json_error("Task file upload permission nai", 403); }
    let bytes = file.bytes().await?;
    let name = file.name();
    let key = format!("task-images/{}/{}-{}", task_id, new_id("img"), name);
    env.bucket("PUBLIC_BUCKET")?.put(&key, bytes).execute().await?;
    let url = format!("https://api.sabbirsuraiya.xyz/files/public/{}", key);
    let id = new_id("taskfile");
    database.prepare("INSERT INTO task_images (id, task_id, file_name, file_url, created_at) VALUES (?1, ?2, ?3, ?4, datetime('now'))")
        .bind(&[JsValue::from_str(&id), JsValue::from_str(&task_id), JsValue::from_str(&name), JsValue::from_str(&url)])?.run().await?;
    json_ok(json!({"ok": true, "url": url}))
}
