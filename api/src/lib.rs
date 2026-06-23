// Shakhi API - Rust Cloudflare Worker backend.
// This file keeps the MVP backend in one place so it is easy for you to understand.

use serde::{Deserialize, Serialize};
use serde_json::json;
use sha2::{Digest, Sha256};
use wasm_bindgen::JsValue;
use worker::*;

// This salt is used only for this starter two-person app.
// Production app should use Argon2/bcrypt and per-user random salt.
const PASSWORD_SALT: &str = "shakhi-fixed-salt-v1";

// This is the public website domain.
// === DOMAIN MARK: change this if your main domain changes. ===
const FRONTEND_ORIGIN: &str = "https://sabbirsuraiya.xyz";

// User row returned from D1.
#[derive(Debug, Deserialize, Serialize, Clone)]
struct UserRow {
    id: String,
    email: String,
    name: String,
    role: String,
    password_hash: String,
}

// Session auth row returned from D1.
#[derive(Debug, Deserialize, Serialize, Clone)]
struct AuthUser {
    id: String,
    email: String,
    name: String,
    role: String,
}

// Login request body.
#[derive(Debug, Deserialize)]
struct LoginRequest {
    email: String,
    password: String,
}

// Password change request body.
#[derive(Debug, Deserialize)]
struct ChangePasswordRequest {
    old_password: String,
    new_password: String,
}

// Task create request body.
#[derive(Debug, Deserialize)]
struct CreateTaskRequest {
    title: String,
    description: String,
    visibility: String,
}

// Chat message request body.
#[derive(Debug, Deserialize)]
struct ChatRequest {
    message: String,
}

// Profile update request body.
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

// Generic count row for dashboard queries.
#[derive(Debug, Deserialize, Serialize)]
struct CountRow {
    count: i64,
}

// Generic percent/count row for public stats.
#[derive(Debug, Deserialize, Serialize)]
struct UserCountRow {
    user_id: String,
    role: String,
    count: i64,
}

// Public success row for each person.
#[derive(Debug, Deserialize, Serialize)]
struct UserSuccessRow {
    role: String,
    total: i64,
    completed: i64,
}

// Task row returned to frontend.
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

// Chat row returned to frontend.
#[derive(Debug, Deserialize, Serialize)]
struct ChatRow {
    id: String,
    sender_id: String,
    sender_name: String,
    message: String,
    created_at: String,
}

// Notification row returned to frontend.
#[derive(Debug, Deserialize, Serialize)]
struct NotificationRow {
    id: String,
    task_id: String,
    title: String,
    body: String,
    created_at: String,
}

// Profile row returned to frontend.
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

// Profile file row returned to frontend.
#[derive(Debug, Deserialize, Serialize)]
struct ProfileFileRow {
    id: String,
    user_id: String,
    file_name: String,
    file_type: String,
    file_url: String,
    created_at: String,
}

// Main Worker entrypoint.
#[event(fetch, respond_with_errors)]
pub async fn main(mut req: Request, env: Env, _ctx: Context) -> Result<Response> {
    // Panic hook makes Rust error logs visible in Wrangler tail.
    console_error_panic_hook::set_once();

    // Browser sends OPTIONS request before POST/PUT for CORS.
    if req.method() == Method::Options {
        return cors(Response::empty()?);
    }

    // Extract request path such as /auth/login.
    let path = req.path();

    // Extract request method such as GET/POST.
    let method = req.method();

    // Health endpoint confirms Worker is alive.
    if method == Method::Get && path == "/health" {
        return json_ok(json!({"ok": true, "app": "Shakhi API"}));
    }

    // Public landing stats endpoint.
    if method == Method::Get && path == "/public/stats" {
        return public_stats(env).await;
    }

    // Public landing task list endpoint.
    if method == Method::Get && path == "/public/tasks" {
        return public_tasks(env).await;
    }

    // Public R2 file endpoint for public task images.
    if method == Method::Get && path.starts_with("/files/public/") {
        let key = path.trim_start_matches("/files/public/").to_string();
        return public_r2_file(env, key).await;
    }

    // Login endpoint.
    if method == Method::Post && path == "/auth/login" {
        return login(req, env).await;
    }

    // Protected endpoints need login token.
    let user = auth_user(&req, &env).await?;

    // Current user endpoint.
    if method == Method::Get && path == "/me" {
        return json_ok(json!({"user": user}));
    }

    // Password change endpoint.
    if method == Method::Post && path == "/auth/change-password" {
        return change_password(req, env, user).await;
    }

    // Dashboard counts and latest tasks endpoint.
    if method == Method::Get && path == "/dashboard" {
        return dashboard(env, user).await;
    }

    // Task list endpoint with query filter.
    if method == Method::Get && path == "/tasks" {
        return list_tasks(req, env, user).await;
    }

    // Task create endpoint.
    if method == Method::Post && path == "/tasks" {
        return create_task(req, env, user).await;
    }

    // Task complete request endpoint.
    if method == Method::Post && path.starts_with("/tasks/") && path.ends_with("/request-complete") {
        let task_id = path.trim_start_matches("/tasks/").trim_end_matches("/request-complete");
        return request_complete(env, user, task_id.to_string()).await;
    }

    // Task accept endpoint.
    if method == Method::Post && path.starts_with("/tasks/") && path.ends_with("/accept") {
        let task_id = path.trim_start_matches("/tasks/").trim_end_matches("/accept");
        return accept_complete(env, user, task_id.to_string()).await;
    }

    // Task cancel endpoint.
    if method == Method::Post && path.starts_with("/tasks/") && path.ends_with("/cancel") {
        let task_id = path.trim_start_matches("/tasks/").trim_end_matches("/cancel");
        return cancel_task(env, user, task_id.to_string()).await;
    }

    // Task retask endpoint.
    if method == Method::Post && path.starts_with("/tasks/") && path.ends_with("/retask") {
        let task_id = path.trim_start_matches("/tasks/").trim_end_matches("/retask");
        return retask(env, user, task_id.to_string()).await;
    }

    // Chat list endpoint.
    if method == Method::Get && path == "/chat" {
        return list_chat(env).await;
    }

    // Chat send endpoint.
    if method == Method::Post && path == "/chat" {
        return send_chat(req, env, user).await;
    }

    // Notification list endpoint.
    if method == Method::Get && path == "/notifications" {
        return list_notifications(env, user).await;
    }

    // Notification accept endpoint.
    if method == Method::Post && path.starts_with("/notifications/") && path.ends_with("/hide") {
        let notification_id = path.trim_start_matches("/notifications/").trim_end_matches("/hide");
        return hide_notification(env, user, notification_id.to_string()).await;
    }

    // Own profile endpoint.
    if method == Method::Get && path == "/profile/me" {
        return profile(env, user.id.clone()).await;
    }

    // Partner profile endpoint.
    if method == Method::Get && path == "/profile/partner" {
        let partner_id = partner_id(&env, &user.id).await?;
        return profile(env, partner_id).await;
    }

    // Own profile update endpoint.
    if method == Method::Post && path == "/profile" {
        return update_profile(req, env, user).await;
    }

    // Task image upload endpoint.
    if method == Method::Post && path == "/files/task-image" {
        return upload_task_image(req, env, user).await;
    }

    // Profile file upload endpoint.
    if method == Method::Post && path == "/files/profile" {
        return upload_profile_file(req, env, user).await;
    }

    // Secure private profile/medical file download endpoint.
    if method == Method::Get && path.starts_with("/files/profile/") {
        let file_id = path.trim_start_matches("/files/profile/").to_string();
        return download_profile_file(env, user, file_id).await;
    }

    // If no route matched, return 404.
    cors(Response::error("Route not found", 404)?)
}

// Adds CORS headers to every response.
fn cors(mut res: Response) -> Result<Response> {
    res.headers_mut().set("Access-Control-Allow-Origin", FRONTEND_ORIGIN)?;
    res.headers_mut().set("Access-Control-Allow-Methods", "GET,POST,OPTIONS")?;
    res.headers_mut().set("Access-Control-Allow-Headers", "Content-Type,Authorization")?;
    res.headers_mut().set("Access-Control-Max-Age", "86400")?;
    Ok(res)
}

// Creates a normal JSON response with CORS.
fn json_ok(value: serde_json::Value) -> Result<Response> {
    let res = Response::from_json(&value)?;
    cors(res)
}

// Creates an error JSON response with CORS.
fn json_error(message: &str, status: u16) -> Result<Response> {
    let mut res = Response::from_json(&json!({"ok": false, "error": message}))?;
    res = res.with_status(status);
    cors(res)
}

// Creates short unique IDs for D1 text primary keys.
fn new_id(prefix: &str) -> String {
    let ms = js_sys::Date::now() as u64;
    let rand = (js_sys::Math::random() * 1_000_000_000.0) as u64;
    format!("{}_{}_{}", prefix, ms, rand)
}

// Hashes password using SHA-256 for the starter app.
fn hash_password(password: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(format!("{}:{}", password, PASSWORD_SALT));
    hex::encode(hasher.finalize())
}

// Gets D1 binding named DB.
fn db(env: &Env) -> Result<worker::d1::D1Database> {
    env.d1("DB")
}

// Reads current logged-in user from Authorization header.
async fn auth_user(req: &Request, env: &Env) -> Result<AuthUser> {
    let auth = req.headers().get("Authorization")?.unwrap_or_default();
    let token = auth.trim_start_matches("Bearer ").trim().to_string();
    if token.is_empty() {
        return Err(Error::RustError("Missing token".to_string()));
    }
    let database = db(env)?;
    let row = database
        .prepare(
            "SELECT users.id, users.email, users.name, users.role
             FROM sessions
             JOIN users ON users.id = sessions.user_id
             WHERE sessions.token = ?1 AND sessions.expires_at > datetime('now')",
        )
        .bind(&[JsValue::from_str(&token)])?
        .first::<AuthUser>(None)
        .await?;
    row.ok_or_else(|| Error::RustError("Invalid token".to_string()))
}

// Finds partner user id for current user.
async fn partner_id(env: &Env, user_id: &str) -> Result<String> {
    let database = db(env)?;
    let row = database
        .prepare("SELECT id, email, name, role, password_hash FROM users WHERE id != ?1 LIMIT 1")
        .bind(&[JsValue::from_str(user_id)])?
        .first::<UserRow>(None)
        .await?;
    Ok(row.ok_or_else(|| Error::RustError("Partner not found".to_string()))?.id)
}

// Handles login and creates a session token.
async fn login(mut req: Request, env: Env) -> Result<Response> {
    let body = req.json::<LoginRequest>().await?;
    let email = body.email.trim().to_lowercase();
    let password_hash = hash_password(&body.password);
    let database = db(&env)?;
    let user = database
        .prepare("SELECT id, email, name, role, password_hash FROM users WHERE lower(email)=?1 AND password_hash=?2")
        .bind(&[JsValue::from_str(&email), JsValue::from_str(&password_hash)])?
        .first::<UserRow>(None)
        .await?;
    let user = match user {
        Some(u) => u,
        None => return json_error("Email ba password vul", 401),
    };
    let token = new_id("sess");
    database
        .prepare("INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?1, ?2, datetime('now'), datetime('now', '+30 days'))")
        .bind(&[JsValue::from_str(&token), JsValue::from_str(&user.id)])?
        .run()
        .await?;
    json_ok(json!({
        "ok": true,
        "token": token,
        "user": {"id": user.id, "email": user.email, "name": user.name, "role": user.role}
    }))
}

// Lets logged-in user change password.
async fn change_password(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let body = req.json::<ChangePasswordRequest>().await?;
    let old_hash = hash_password(&body.old_password);
    let new_hash = hash_password(&body.new_password);
    let database = db(&env)?;
    let found = database
        .prepare("SELECT id, email, name, role, password_hash FROM users WHERE id=?1 AND password_hash=?2")
        .bind(&[JsValue::from_str(&user.id), JsValue::from_str(&old_hash)])?
        .first::<UserRow>(None)
        .await?;
    if found.is_none() {
        return json_error("Old password vul", 400);
    }
    database
        .prepare("UPDATE users SET password_hash=?1, updated_at=datetime('now') WHERE id=?2")
        .bind(&[JsValue::from_str(&new_hash), JsValue::from_str(&user.id)])?
        .run()
        .await?;
    json_ok(json!({"ok": true, "message": "Password change hoyeche"}))
}

// Public landing love and success stats.
async fn public_stats(env: Env) -> Result<Response> {
    let database = db(&env)?;
    let rows = database
        .prepare(
            "SELECT users.id AS user_id, users.role AS role, COUNT(tasks.id) AS count
             FROM users
             LEFT JOIN tasks ON tasks.assigned_to = users.id
               AND tasks.status='completed'
               AND tasks.completed_at >= datetime('now', '-30 days')
             GROUP BY users.id, users.role",
        )
        .all()
        .await?
        .results::<UserCountRow>()?;
    let highest = rows.iter().map(|r| r.count).max().unwrap_or(0) + 1;
    let husband_count = rows.iter().find(|r| r.role == "husband").map(|r| r.count).unwrap_or(0);
    let wife_count = rows.iter().find(|r| r.role == "wife").map(|r| r.count).unwrap_or(0);
    let husband_love = percent_by_divider(husband_count, highest);
    let wife_love = percent_by_divider(wife_count, highest);
    let total = first_count(&database, "SELECT COUNT(*) AS count FROM tasks", vec![]).await?;
    let completed = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE status='completed'", vec![]).await?;
    let success = if total <= 0 { 0 } else { ((completed as f64 / total as f64) * 100.0).ceil() as i64 };

    let success_rows = database
        .prepare(
            "SELECT users.role AS role,
                    COUNT(tasks.id) AS total,
                    SUM(CASE WHEN tasks.status='completed' THEN 1 ELSE 0 END) AS completed
             FROM users
             LEFT JOIN tasks ON tasks.assigned_to = users.id
             GROUP BY users.id, users.role",
        )
        .all()
        .await?
        .results::<UserSuccessRow>()?;
    let husband_total = success_rows.iter().find(|r| r.role == "husband").map(|r| r.total).unwrap_or(0);
    let wife_total = success_rows.iter().find(|r| r.role == "wife").map(|r| r.total).unwrap_or(0);
    let husband_completed = success_rows.iter().find(|r| r.role == "husband").map(|r| r.completed).unwrap_or(0);
    let wife_completed = success_rows.iter().find(|r| r.role == "wife").map(|r| r.completed).unwrap_or(0);
    let husband_success = if husband_total <= 0 { 0 } else { ((husband_completed as f64 / husband_total as f64) * 100.0).ceil() as i64 }.min(100);
    let wife_success = if wife_total <= 0 { 0 } else { ((wife_completed as f64 / wife_total as f64) * 100.0).ceil() as i64 }.min(100);

    json_ok(json!({
        "love": {"husband": husband_love, "wife": wife_love, "husband_completed_30_days": husband_count, "wife_completed_30_days": wife_count},
        "success": {"husband": husband_success, "wife": wife_success, "husband_total": husband_total, "wife_total": wife_total, "husband_completed": husband_completed, "wife_completed": wife_completed},
        "success_percent": success.min(100),
        "total_tasks": total,
        "completed_tasks": completed
    }))
}

// Helper for love percent formula.
fn percent_by_divider(count: i64, divider: i64) -> i64 {
    if divider <= 0 { return 0; }
    let value = ((count as f64 * 100.0) / divider as f64).ceil() as i64;
    value.min(100)
}

// Public task list.
async fn public_tasks(env: Env) -> Result<Response> {
    let database = db(&env)?;
    let tasks = database.prepare(task_select_sql("WHERE tasks.visibility='public'", "ORDER BY tasks.created_at DESC LIMIT 50")).all().await?.results::<TaskRow>()?;
    json_ok(json!({"tasks": tasks}))
}

// Dashboard endpoint.
async fn dashboard(env: Env, user: AuthUser) -> Result<Response> {
    let database = db(&env)?;
    let total_task = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE assigned_to=?1", vec![user.id.clone()]).await?;
    let total_complete = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE assigned_to=?1 AND status='completed'", vec![user.id.clone()]).await?;
    let this_month_task = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE assigned_to=?1 AND strftime('%Y-%m', created_at)=strftime('%Y-%m', 'now')", vec![user.id.clone()]).await?;
    let this_month_complete = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE assigned_to=?1 AND status='completed' AND strftime('%Y-%m', completed_at)=strftime('%Y-%m', 'now')", vec![user.id.clone()]).await?;
    let total_cancel_task = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE creator_id=?1 AND status='cancelled'", vec![user.id.clone()]).await?;
    let total_uncomplete = first_count(&database, "SELECT COUNT(*) AS count FROM tasks WHERE assigned_to=?1 AND status IN ('pending','completion_requested')", vec![user.id.clone()]).await?;
    let latest = database
        .prepare(task_select_sql("WHERE tasks.assigned_to=?1 OR tasks.creator_id=?1", "ORDER BY tasks.created_at DESC LIMIT 12"))
        .bind(&[JsValue::from_str(&user.id)])?
        .all()
        .await?
        .results::<TaskRow>()?;
    json_ok(json!({
        "stats": {
            "total_task": total_task,
            "total_complete": total_complete,
            "this_month_task": this_month_task,
            "this_month_complete": this_month_complete,
            "total_cancel_task": total_cancel_task,
            "total_uncomplete": total_uncomplete
        },
        "latest_tasks": latest
    }))
}

// Reusable SELECT for task rows.
fn task_select_sql(where_sql: &str, tail_sql: &str) -> String {
    format!(
        "SELECT tasks.id,
                tasks.creator_id,
                creator.name AS creator_name,
                tasks.assigned_to,
                assigned.name AS assigned_name,
                tasks.title,
                tasks.description,
                tasks.visibility,
                tasks.status,
                COALESCE(tasks.cancelled_by, '') AS cancelled_by,
                tasks.created_at,
                COALESCE(tasks.completed_at, '') AS completed_at,
                COALESCE(tasks.cancelled_at, '') AS cancelled_at,
                COALESCE((SELECT file_url FROM task_images WHERE task_images.task_id=tasks.id ORDER BY created_at DESC LIMIT 1), '') AS image_url
         FROM tasks
         JOIN users creator ON creator.id=tasks.creator_id
         JOIN users assigned ON assigned.id=tasks.assigned_to
         {} {}",
        where_sql, tail_sql
    )
}

// Generic count helper.
async fn first_count(database: &worker::d1::D1Database, sql: &str, values: Vec<String>) -> Result<i64> {
    let js_values: Vec<JsValue> = values.iter().map(|v| JsValue::from_str(v)).collect();
    let stmt = if js_values.is_empty() {
        database.prepare(sql)
    } else {
        database.prepare(sql).bind(&js_values)?
    };
    let row = stmt.first::<CountRow>(None).await?;
    Ok(row.map(|r| r.count).unwrap_or(0))
}

// Lists tasks by filter.
async fn list_tasks(req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let url = req.url()?;
    let filter = url.query_pairs().find(|(k, _)| k == "filter").map(|(_, v)| v.to_string()).unwrap_or_else(|| "assigned".to_string());
    let database = db(&env)?;
    let (where_sql, bind_user) = match filter.as_str() {
        "created" => ("WHERE tasks.creator_id=?1".to_string(), user.id.clone()),
        "my_cancelled" => ("WHERE tasks.cancelled_by=?1".to_string(), user.id.clone()),
        "partner_cancelled" => ("WHERE tasks.creator_id=?1 AND tasks.status='cancelled'".to_string(), user.id.clone()),
        "completed" => ("WHERE tasks.assigned_to=?1 AND tasks.status='completed'".to_string(), user.id.clone()),
        "uncomplete" => ("WHERE tasks.assigned_to=?1 AND tasks.status IN ('pending','completion_requested')".to_string(), user.id.clone()),
        "public" => ("WHERE tasks.visibility='public'".to_string(), user.id.clone()),
        _ => ("WHERE tasks.assigned_to=?1".to_string(), user.id.clone()),
    };
    let tasks = database
        .prepare(task_select_sql(&where_sql, "ORDER BY tasks.created_at DESC LIMIT 200"))
        .bind(&[JsValue::from_str(&bind_user)])?
        .all()
        .await?
        .results::<TaskRow>()?;
    json_ok(json!({"tasks": tasks, "filter": filter}))
}

// Creates a new task for the partner.
async fn create_task(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let body = req.json::<CreateTaskRequest>().await?;
    let title = body.title.trim().to_string();
    if title.is_empty() {
        return json_error("Task title lagbe", 400);
    }
    let visibility = if body.visibility == "public" { "public" } else { "private" };
    let assigned_to = partner_id(&env, &user.id).await?;
    let task_id = new_id("task");
    let database = db(&env)?;
    database
        .prepare("INSERT INTO tasks (id, creator_id, assigned_to, title, description, visibility, status, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'pending', datetime('now'))")
        .bind(&[
            JsValue::from_str(&task_id),
            JsValue::from_str(&user.id),
            JsValue::from_str(&assigned_to),
            JsValue::from_str(&title),
            JsValue::from_str(&body.description),
            JsValue::from_str(visibility),
        ])?
        .run()
        .await?;
    json_ok(json!({"ok": true, "task_id": task_id}))
}

// Assigned user requests complete.
async fn request_complete(env: Env, user: AuthUser, task_id: String) -> Result<Response> {
    let database = db(&env)?;
    let task = database
        .prepare("SELECT creator_id AS id, '' AS email, '' AS name, '' AS role, '' AS password_hash FROM tasks WHERE id=?1 AND assigned_to=?2")
        .bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id)])?
        .first::<UserRow>(None)
        .await?;
    if task.is_none() { return json_error("Ei task tomar assigned na", 403); }
    database.prepare("UPDATE tasks SET status='completion_requested' WHERE id=?1").bind(&[JsValue::from_str(&task_id)])?.run().await?;
    let creator_id = task.unwrap().id;
    let n_id = new_id("noti");
    database
        .prepare("INSERT INTO notifications (id, user_id, task_id, title, body, is_hidden, created_at) VALUES (?1, ?2, ?3, 'Task Complete Request', 'Partner task complete request dise. Accept korle completed hobe.', 0, datetime('now'))")
        .bind(&[JsValue::from_str(&n_id), JsValue::from_str(&creator_id), JsValue::from_str(&task_id)])?
        .run()
        .await?;
    json_ok(json!({"ok": true}))
}

// Creator accepts complete request.
async fn accept_complete(env: Env, user: AuthUser, task_id: String) -> Result<Response> {
    let database = db(&env)?;
    let allowed = database
        .prepare("SELECT COUNT(*) AS count FROM tasks WHERE id=?1 AND creator_id=?2 AND status='completion_requested'")
        .bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id)])?
        .first::<CountRow>(None)
        .await?
        .map(|r| r.count)
        .unwrap_or(0);
    if allowed == 0 { return json_error("Accept korar permission nai", 403); }
    database.prepare("UPDATE tasks SET status='completed', completed_at=datetime('now') WHERE id=?1").bind(&[JsValue::from_str(&task_id)])?.run().await?;
    database.prepare("UPDATE notifications SET is_hidden=1 WHERE task_id=?1 AND user_id=?2").bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id)])?.run().await?;
    json_ok(json!({"ok": true}))
}

// Assigned user cancels task.
async fn cancel_task(env: Env, user: AuthUser, task_id: String) -> Result<Response> {
    let database = db(&env)?;
    let allowed = database
        .prepare("SELECT COUNT(*) AS count FROM tasks WHERE id=?1 AND assigned_to=?2 AND status IN ('pending','completion_requested')")
        .bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id)])?
        .first::<CountRow>(None)
        .await?
        .map(|r| r.count)
        .unwrap_or(0);
    if allowed == 0 { return json_error("Cancel korar permission nai", 403); }
    database
        .prepare("UPDATE tasks SET status='cancelled', cancelled_by=?1, cancelled_at=datetime('now') WHERE id=?2")
        .bind(&[JsValue::from_str(&user.id), JsValue::from_str(&task_id)])?
        .run()
        .await?;
    json_ok(json!({"ok": true}))
}

// Creator can re-task a cancelled task.
async fn retask(env: Env, user: AuthUser, task_id: String) -> Result<Response> {
    let database = db(&env)?;
    let allowed = database
        .prepare("SELECT COUNT(*) AS count FROM tasks WHERE id=?1 AND creator_id=?2 AND status='cancelled'")
        .bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id)])?
        .first::<CountRow>(None)
        .await?
        .map(|r| r.count)
        .unwrap_or(0);
    if allowed == 0 { return json_error("Retask korar permission nai", 403); }
    database
        .prepare("UPDATE tasks SET status='pending', cancelled_by=NULL, cancelled_at=NULL WHERE id=?1")
        .bind(&[JsValue::from_str(&task_id)])?
        .run()
        .await?;
    json_ok(json!({"ok": true}))
}

// Lists recent chat messages.
async fn list_chat(env: Env) -> Result<Response> {
    let database = db(&env)?;
    let rows = database
        .prepare("SELECT chat_messages.id, chat_messages.sender_id, users.name AS sender_name, chat_messages.message, chat_messages.created_at FROM chat_messages JOIN users ON users.id=chat_messages.sender_id ORDER BY chat_messages.created_at DESC LIMIT 100")
        .all()
        .await?
        .results::<ChatRow>()?;
    json_ok(json!({"messages": rows.into_iter().rev().collect::<Vec<_>>() }))
}

// Sends a chat message.
async fn send_chat(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let body = req.json::<ChatRequest>().await?;
    let message = body.message.trim().to_string();
    if message.is_empty() { return json_error("Message empty", 400); }
    let id = new_id("msg");
    let database = db(&env)?;
    database
        .prepare("INSERT INTO chat_messages (id, sender_id, message, created_at) VALUES (?1, ?2, ?3, datetime('now'))")
        .bind(&[JsValue::from_str(&id), JsValue::from_str(&user.id), JsValue::from_str(&message)])?
        .run()
        .await?;
    json_ok(json!({"ok": true, "id": id}))
}

// Lists visible notifications.
async fn list_notifications(env: Env, user: AuthUser) -> Result<Response> {
    let database = db(&env)?;
    let rows = database
        .prepare("SELECT id, task_id, title, body, created_at FROM notifications WHERE user_id=?1 AND is_hidden=0 ORDER BY created_at DESC LIMIT 100")
        .bind(&[JsValue::from_str(&user.id)])?
        .all()
        .await?
        .results::<NotificationRow>()?;
    json_ok(json!({"notifications": rows}))
}

// Hides a notification after user handles it.
async fn hide_notification(env: Env, user: AuthUser, notification_id: String) -> Result<Response> {
    let database = db(&env)?;
    database
        .prepare("UPDATE notifications SET is_hidden=1 WHERE id=?1 AND user_id=?2")
        .bind(&[JsValue::from_str(&notification_id), JsValue::from_str(&user.id)])?
        .run()
        .await?;
    json_ok(json!({"ok": true}))
}

// Returns a profile plus profile files.
async fn profile(env: Env, user_id: String) -> Result<Response> {
    let database = db(&env)?;
    let profile = database
        .prepare("SELECT user_id, full_name, phone, address, date_of_birth, education, skills, work_experience, emergency_contact, blood_group, medical_note, COALESCE(photo_url, '') AS photo_url, updated_at FROM profiles WHERE user_id=?1")
        .bind(&[JsValue::from_str(&user_id)])?
        .first::<ProfileRow>(None)
        .await?;
    let files = database
        .prepare("SELECT id, user_id, file_name, file_type, file_url, created_at FROM profile_files WHERE user_id=?1 ORDER BY created_at DESC")
        .bind(&[JsValue::from_str(&user_id)])?
        .all()
        .await?
        .results::<ProfileFileRow>()?;
    json_ok(json!({"profile": profile, "files": files}))
}

// Updates own profile.
async fn update_profile(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let body = req.json::<ProfileRequest>().await?;
    let database = db(&env)?;
    database
        .prepare("UPDATE profiles SET full_name=?1, phone=?2, address=?3, date_of_birth=?4, education=?5, skills=?6, work_experience=?7, emergency_contact=?8, blood_group=?9, medical_note=?10, updated_at=datetime('now') WHERE user_id=?11")
        .bind(&[
            JsValue::from_str(&body.full_name),
            JsValue::from_str(&body.phone),
            JsValue::from_str(&body.address),
            JsValue::from_str(&body.date_of_birth),
            JsValue::from_str(&body.education),
            JsValue::from_str(&body.skills),
            JsValue::from_str(&body.work_experience),
            JsValue::from_str(&body.emergency_contact),
            JsValue::from_str(&body.blood_group),
            JsValue::from_str(&body.medical_note),
            JsValue::from_str(&user.id),
        ])?
        .run()
        .await?;
    json_ok(json!({"ok": true}))
}

// Uploads one task image to the public bucket and stores the URL in D1.
async fn upload_task_image(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let form = req.form_data().await?;
    let task_id = match form.get("task_id") {
        Some(FormEntry::Field(v)) => v,
        _ => return json_error("task_id lagbe", 400),
    };
    let file = match form.get("file") {
        Some(FormEntry::File(f)) => f,
        _ => return json_error("file lagbe", 400),
    };
    let database = db(&env)?;
    let allowed = database.prepare("SELECT COUNT(*) AS count FROM tasks WHERE id=?1 AND (creator_id=?2 OR assigned_to=?2)").bind(&[JsValue::from_str(&task_id), JsValue::from_str(&user.id)])?.first::<CountRow>(None).await?.map(|r| r.count).unwrap_or(0);
    if allowed == 0 { return json_error("Task file upload permission nai", 403); }
    let bytes = file.bytes().await?;
    let name = file.name().unwrap_or_else(|| "task-image.bin".to_string());
    let key = format!("task-images/{}/{}-{}", task_id, new_id("img"), name);
    let bucket = env.bucket("PUBLIC_BUCKET")?;
    bucket.put(&key, bytes).execute().await?;
    let url = format!("https://api.sabbirsuraiya.xyz/files/public/{}", key);
    let id = new_id("taskfile");
    database.prepare("INSERT INTO task_images (id, task_id, file_name, file_url, created_at) VALUES (?1, ?2, ?3, ?4, datetime('now'))").bind(&[JsValue::from_str(&id), JsValue::from_str(&task_id), JsValue::from_str(&name), JsValue::from_str(&url)])?.run().await?;
    json_ok(json!({"ok": true, "url": url}))
}

// Uploads profile/medical file to private bucket but stores a Worker-served URL placeholder.
async fn upload_profile_file(mut req: Request, env: Env, user: AuthUser) -> Result<Response> {
    let form = req.form_data().await?;
    let file_type = match form.get("file_type") {
        Some(FormEntry::Field(v)) => v,
        _ => "medical".to_string(),
    };
    let file = match form.get("file") {
        Some(FormEntry::File(f)) => f,
        _ => return json_error("file lagbe", 400),
    };
    let bytes = file.bytes().await?;
    let name = file.name().unwrap_or_else(|| "profile-file.bin".to_string());
    let key = format!("profile-files/{}/{}-{}", user.id, new_id("file"), name);
    let bucket = env.bucket("PRIVATE_BUCKET")?;
    bucket.put(&key, bytes).execute().await?;
    let url = format!("private://{}", key);
    let id = new_id("profilefile");
    let database = db(&env)?;
    database.prepare("INSERT INTO profile_files (id, user_id, file_name, file_type, file_url, created_at) VALUES (?1, ?2, ?3, ?4, ?5, datetime('now'))").bind(&[JsValue::from_str(&id), JsValue::from_str(&user.id), JsValue::from_str(&name), JsValue::from_str(&file_type), JsValue::from_str(&url)])?.run().await?;
    json_ok(json!({"ok": true, "file_url": url}))
}


// Downloads a private profile/medical file from R2 if current user is owner or partner.
async fn download_profile_file(env: Env, user: AuthUser, file_id: String) -> Result<Response> {
    let database = db(&env)?;
    let file = database
        .prepare("SELECT id, user_id, file_name, file_type, file_url, created_at FROM profile_files WHERE id=?1")
        .bind(&[JsValue::from_str(&file_id)])?
        .first::<ProfileFileRow>(None)
        .await?;
    let file = match file {
        Some(f) => f,
        None => return json_error("File paowa jai nai", 404),
    };
    let partner = partner_id(&env, &user.id).await?;
    if file.user_id != user.id && file.user_id != partner {
        return json_error("Ei file dekhar permission nai", 403);
    }
    let key = file.file_url.trim_start_matches("private://").to_string();
    let bucket = env.bucket("PRIVATE_BUCKET")?;
    let object = bucket.get(&key).execute().await?;
    let object = match object {
        Some(o) => o,
        None => return json_error("R2 file missing", 404),
    };
    let body = match object.body() {
        Some(b) => b,
        None => return json_error("File body empty", 404),
    };
    let bytes = body.bytes().await?;
    let mut res = Response::from_bytes(bytes)?;
    res.headers_mut().set("Content-Disposition", &format!("attachment; filename=\"{}\"", file.file_name.replace('"', "")))?;
    cors(res)
}


// Serves a public R2 file, mainly task images, without login.
async fn public_r2_file(env: Env, key: String) -> Result<Response> {
    let bucket = env.bucket("PUBLIC_BUCKET")?;
    let object = bucket.get(&key).execute().await?;
    let object = match object {
        Some(o) => o,
        None => return json_error("Public file missing", 404),
    };
    let body = match object.body() {
        Some(b) => b,
        None => return json_error("Public file body empty", 404),
    };
    let bytes = body.bytes().await?;
    let res = Response::from_bytes(bytes)?;
    cors(res)
}
