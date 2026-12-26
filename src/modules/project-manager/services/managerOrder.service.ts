import api from "@/lib/axios";

// ─── Shared Roles Typings ──────────────────────────────────────────────────────
export type UserRole = "admin" | "manager" | "project-manager" | "sales";

function buildPMOrdersParams(
  page: number = 1,
  pageSize: number = 5,
  orderStatus?: string,
  commitToDate?: string,
  completionDate?: string,
  categoryId?: number,
  hasOrderNumber?: boolean,
  search?: string,
  extraParams?: Record<string, any>
): Record<string, any> {
  const params: Record<string, any> = { page, page_size: pageSize };
  if (hasOrderNumber !== undefined) {
    params.has_order_number = hasOrderNumber;
  }
  if (orderStatus) params.order_status = orderStatus;
  if (commitToDate) params.commit_to_date = commitToDate;
  if (completionDate) params.completion_date = completionDate;
  if (categoryId) params.category_id = categoryId;
  if (search) params.search = search;
  if (extraParams) Object.assign(params, extraParams);
  return params;
}

// 1. പ്രോജക്റ്റ് മാനേജർ ഓർഡറുകൾ ഫെച്ച് ചെയ്യുന്നു (Ongoing Orders)
export async function getPMOrders(
  page: number = 1,
  pageSize: number = 5,
  orderStatus?: string,
  commitToDate?: string,
  completionDate?: string,
  role: UserRole = "project-manager",
  categoryId?: number,
  hasOrderNumber?: boolean,
  search?: string,
  extraParams?: Record<string, any>
): Promise<any> {
  const params = buildPMOrdersParams(
    page,
    pageSize,
    orderStatus,
    commitToDate,
    completionDate,
    categoryId,
    hasOrderNumber,
    search,
    extraParams
  );
  const response = await api.get(`/${role}/orders`, { params });
  return response.data;
}

// 1b. Fetch orders along with nested project department progress statuses
export async function getPMOrdersWithDepartments(
  page: number = 1,
  pageSize: number = 5,
  orderStatus?: string,
  commitToDate?: string,
  completionDate?: string,
  role: UserRole = "project-manager",
  categoryId?: number,
  hasOrderNumber?: boolean,
  search?: string,
  extraParams?: Record<string, any>
): Promise<any> {
  const params = buildPMOrdersParams(
    page,
    pageSize,
    orderStatus,
    commitToDate,
    completionDate,
    categoryId,
    hasOrderNumber,
    search,
    extraParams
  );
  const response = await api.get(`/${role}/orders/list_orders_with_departments`, { params });
  return response.data;
}

// 2. പുതിയ ഓർഡർ നമ്പർ അസൈൻ ചെയ്യുന്നു (Generate Order ID for new orders)
export async function assignOrderNumber(orderId: number, orderNumber: string): Promise<any> {
  const response = await api.patch(`/project-manager/orders/${orderId}/order-number`, {
    order_number: orderNumber
  });
  return response.data;
}

// 2b. ഓർഡർ നമ്പർ എഡിറ്റ് / അപ്ഡേറ്റ് ചെയ്യുന്നു (Edit Order Number on existing orders)
export async function editOrderNumber(orderId: number, orderNumber: string): Promise<any> {
  const response = await api.put(
    `/project-manager/orders/${orderId}/edit-order-number`,
    { order_number: orderNumber },
    { params: { order_number: orderNumber } }
  );
  return response.data;
}

export const updateOrderNumber = editOrderNumber;

// 3. ഓർഡർ സ്പെസിഫിക്കേഷനുകൾ എടുക്കുന്നു
export async function getPMOrderById(orderId: number, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/orders/${orderId}`);
  return response.data;
}

// 4. പ്രൊജക്റ്റ് ഡിപ്പാർട്ട്മെന്റ് ലിസ്റ്റ് (പുതിയത് 🌟)
export async function getPMProjectDepartments(): Promise<any[]> {
  const response = await api.get("/project-manager/projects/departments");
  return response.data;
}

// 5. പ്രൊജക്റ്റ് സ്റ്റാഫ് ലിസ്റ്റ് (പുതിയത് 🌟)
export async function getPMProjectStaffs(
  roleId?: number,
  role: UserRole = "project-manager",
  categoryId?: number
): Promise<any[]> {
  const params: any = {};
  if (roleId) params.role_id = roleId;
  if (categoryId) params.category_id = categoryId;
  const response = await api.get(`/${role}/projects/staffs`, { params });
  return response.data;
}

// 6. ടാസ്ക് അസൈൻ ചെയ്യുന്നു (പുതിയത് 🌟)
export async function assignProjectTask(payload: any): Promise<any> {
  const response = await api.post("/project-manager/projects/tasks", payload);
  return response.data;
}

// 7. സിംഗിൾ പ്രൊജക്റ്റിന്റെ മുഴുവൻ വിവരങ്ങളും ഫെച്ച് ചെയ്യുന്നു (/api/v1/project-manager/projects/[projectId])
export async function getPMProjectById(projectId: number, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/projects/${projectId}`);
  return response.data;
}

// 8. PM Design ചെയ്യാനുള്ള പ്രൊജക്റ്റുകൾ ലിസ്റ്റ് ചെയ്യുന്നു 🌟
export async function getProjectsForDesignList(
  page: number = 1,
  pageSize: number = 5,
  designDate?: string,
  designTaskAssigned?: boolean,
  role: UserRole = "project-manager",
  categoryId?: number,
  designToDate?: string,
  search?: string,
  designFromDate?: string,
  createdBy?: number
): Promise<any> {
  const params: any = { page, page_size: pageSize };
  if (designDate) {
    params.design_date = designDate;
  }
  if (designFromDate) {
    params.design_from_date = designFromDate;
  }
  if (designToDate) {
    params.design_to_date = designToDate;
  }
  if (designTaskAssigned !== undefined) {
    params.design_task_assigned = designTaskAssigned;
  }
  if (categoryId) {
    params.category_id = categoryId;
  }
  if (search) {
    params.search = search;
  }
  if (createdBy !== undefined) {
    params.created_by = createdBy;
  }

  const response = await api.get(`/${role}/projects/projects-for-design`, { params });
  return response.data;
}

// 9. പ്രിന്റിംഗ് ചെയ്യാനുള്ള പ്രൊജക്റ്റുകൾ ഫെച്ച് ചെയ്യുന്നു (/project-manager/projects/projects-for-print)
export async function getProjectsForPrintList(
  page: number = 1,
  pageSize: number = 5,
  printingDate?: string,
  printingTaskAssigned?: boolean,
  role: UserRole = "project-manager",
  categoryId?: number,
  printingToDate?: string,
  search?: string,
  printingFromDate?: string,
  createdBy?: number
): Promise<any> {
  const params: any = { page, page_size: pageSize };
  if (printingDate) {
    params.printing_date = printingDate;
  }
  if (printingFromDate) {
    params.printing_from_date = printingFromDate;
  }
  if (printingToDate) {
    params.printing_to_date = printingToDate;
  }
  if (printingTaskAssigned !== undefined) {
    params.printing_task_assigned = printingTaskAssigned;
  }
  if (categoryId) {
    params.category_id = categoryId;
  }
  if (search) {
    params.search = search;
  }
  if (createdBy !== undefined) {
    params.created_by = createdBy;
  }

  const response = await api.get(`/${role}/projects/projects-for-print`, { params });
  return response.data;
}

// 10. പ്രിന്റിങ് സബ്-ഡിപ്പാർട്ട്മെന്റുകളുടെ ലിസ്റ്റ് എടുക്കുന്നു (/project-manager/projects/sub-departments/2)
export async function getPMSubDepartments(departmentId: number = 2): Promise<any[]> {
  const response = await api.get(`/project-manager/projects/sub-departments/${departmentId}`);
  return response.data;
}

// 11. പ്രിന്റിങ് ടാസ്ക് അസൈൻ ചെയ്യുന്നു (POST: /project-manager/projects/printing-tasks)
export async function assignPrintingTask(payload: any): Promise<any> {
  const response = await api.post("/project-manager/projects/printing-tasks", payload);
  return response.data;
}

// 12. പ്രൊഡക്ഷന് വേണ്ടിയുള്ള പ്രൊജക്റ്റുകൾ ലിസ്റ്റ് ചെയ്യുന്നു (/project-manager/projects/projects-for-production)
export async function getProjectsForProductionList(
  page: number = 1,
  pageSize: number = 5,
  taskAssigned?: boolean,
  role: UserRole = "project-manager",
  categoryId?: number,
  search?: string,
  createdBy?: number,
  extraParams?: Record<string, string | number | boolean>
): Promise<any> {
  const params: any = { page, page_size: pageSize };
  if (taskAssigned !== undefined) {
    params.production_task_assigned = taskAssigned;
  }
  if (categoryId) {
    params.category_id = categoryId;
  }
  if (search) {
    params.search = search;
  }
  if (createdBy !== undefined) {
    params.created_by = createdBy;
  }
  if (extraParams) {
    Object.assign(params, extraParams);
  }
  const response = await api.get(`/${role}/projects/projects-for-production`, { params });
  return response.data;
}

// 13. പ്രൊഡക്ഷൻ ടാസ്ക് അസൈൻ ചെയ്യുന്നു (POST: /project-manager/projects/printing-tasks with department_id: 3)
export async function assignProductionTask(payload: any): Promise<any> {
  const response = await api.post("/project-manager/projects/printing-tasks", payload);
  return response.data;
}

// 14. PM Logistics List API (/project-manager/projects/projects-for-logistics)
export async function getProjectsForLogisticsList(
  page: number = 1,
  pageSize: number = 5,
  logisticsTaskAssigned?: boolean,
  tasksCompletedStatus?: boolean,
  role: UserRole = "project-manager",
  categoryId?: number,
  search?: string,
  createdBy?: number,
  extraParams?: Record<string, string | number | boolean>
): Promise<any> {
  const params: any = { page, page_size: pageSize };
  if (logisticsTaskAssigned !== undefined) {
    params.logistics_task_assigned = logisticsTaskAssigned;
  }
  if (tasksCompletedStatus !== undefined) {
    params.tasks_completed_status = tasksCompletedStatus;
  }
  if (categoryId) {
    params.category_id = categoryId;
  }
  if (search) {
    params.search = search;
  }
  if (createdBy !== undefined) {
    params.created_by = createdBy;
  }
  if (extraParams) {
    Object.assign(params, extraParams);
  }
  const response = await api.get(`/${role}/projects/projects-for-logistics`, { params });
  return response.data;
}

// 15. PM Logistics Task Assign API (POST: /project-manager/projects/tasks with sub_department_id: 0)
export async function assignLogisticsTask(payload: any): Promise<any> {
  const response = await api.post("/project-manager/projects/tasks", payload);
  return response.data;
}

// 16. All Projects List with Filters (/project-manager/projects/all-project)
export async function getAllPMProjects(filters: any = {}, role: UserRole = "project-manager"): Promise<any> {
  const params: any = { ...filters };
  const response = await api.get(`/${role}/projects/all-project`, {
    params,
  });
  return response.data;
}

// 17. Project Department Progress Timeline (/project-manager/projects/[projectId]/status)
export async function getPMProjectStatusTimeline(projectId: number, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/projects/${projectId}/status`);
  return response.data;
}

// 18. Multi-Department Task Assignment (POST: /project-manager/projects/tasks)
export async function assignGeneralProjectTask(payload: any): Promise<any> {
  const response = await api.post("/project-manager/projects/tasks", payload);
  return response.data;
}

// 19. Order Projects Department Assignment Status Fetch (/project-manager/orders/[orderId]/projects-assignments)
export async function getOrderProjectsAssignments(orderId: number, role: UserRole = "project-manager"): Promise<any[]> {
  const response = await api.get(`/${role}/orders/${orderId}/projects-assignments`);
  return response.data;
}

// 20. Update Project Department Assignments & Dates (PATCH: /project-manager/orders/projects/[projectId]/departments)
export async function updateProjectDepartmentAssignments(projectId: number, payload: any): Promise<any> {
  const response = await api.patch(`/project-manager/orders/projects/${projectId}/departments`, payload);
  return response.data;
}

export interface PMTaskOrderGroup {
  order_id?: number;
  id?: number;
  order_number?: string;
  tasks?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

export interface PMTasksMasterListResponse {
  items?: PMTaskOrderGroup[];
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
  projects_total_count?: number;
  projects_page_size?: number;
  total_projects_quantity?: number;
  pagination?: {
    page?: number;
    page_size?: number;
    total_count?: number;
    total_pages?: number;
    projects_total_count?: number;
    projects_page_size?: number;
    total_projects_quantity?: number;
  };
  [key: string]: unknown;
}

// 21. PM Master Tasks List with Filters (/project-manager/tasks/)
export async function getPMTasksMasterList(
  page: number = 1,
  pageSize: number = 5,
  filters: any = {},
  role: UserRole = "project-manager"
): Promise<PMTasksMasterListResponse> {
  const params: any = { page, page_size: pageSize, ...filters };
  const response = await api.get<PMTasksMasterListResponse>(`/${role}/tasks/`, { params });
  return response.data;
}

// 22. PM Task Specifications Details (/project-manager/tasks/[taskId]/project-details)
export async function getPMTaskDetailsById(taskId: number, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/tasks/${taskId}/project-details`);
  return response.data;
}

// 1. പ്രോജക്റ്റ് മാനേജർ ഓർഡറുകൾ ഫെച്ച് ചെയ്യുന്നു (Has Order Number False)
export async function getPMNewOrders(
  page: number = 1,
  pageSize: number = 5,
  role: UserRole = "project-manager",
  categoryId?: number,
  orderStatus: string = "Confirmed",
  search?: string
): Promise<any> {
  const params: any = { page, page_size: pageSize, has_order_number: false, is_quotation: false };
  if (categoryId) {
    params.category_id = categoryId;
  }
  if (orderStatus) {
    params.order_status = orderStatus;
  }
  if (search) {
    params.search = search;
  }
  const response = await api.get(`/${role}/orders`, { params });
  return response.data;
}

// 23. Customer Approval Pending Projects list (/{role}/projects/customer-approval-pending)
export async function getCustomerApprovalPendingProjects(
  page: number = 1,
  pageSize: number = 5,
  role: UserRole = "admin",
  categoryId?: number,
  staffId?: number
): Promise<any> {
  const params: Record<string, number> = { page, page_size: pageSize };
  if (categoryId) params.category_id = categoryId;
  if (staffId !== undefined) params.staff_id = staffId;
  const response = await api.get(`/${role}/projects/customer-approval-pending`, { params });
  return response.data;
}

// 24. To Close Orders list (/${role}/orders?order_status=Delivered)
export async function getToCloseOrders(
  page: number = 1,
  pageSize: number = 5,
  role: UserRole = "admin",
  categoryId?: number
): Promise<any> {
  const params: any = { page, page_size: pageSize, order_status: "Delivered" };
  if (categoryId) params.category_id = categoryId;
  const response = await api.get(`/${role}/orders`, { params });
  return response.data;
}

// ─── Dashboard Stats APIs (New) ───────────────────────────────────────────────

export interface DashboardFilter {
  category_id?: number;
  staff_id?: number;
  department_id?: number;
  sub_department_id?: number;
  month?: string;
  year?: number;
  day?: string;
  date?: string;
  from_date?: string;
  to_date?: string;
  upto_today?: boolean;
}

const buildRoleParams = (filters: DashboardFilter, role: UserRole) => {
  const params: any = { ...filters };
  return params;
};

export async function getProjectManagerSalesKpiCards(filters: DashboardFilter = {}, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/sales-kpi-cards`, { params: buildRoleParams(filters, role) });
  return response.data;
}

export async function getProjectManagerOrderStatus(filters: DashboardFilter = {}, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/sales-kpi-cards/order-status`, { params: buildRoleParams(filters, role) });
  return response.data;
}

export interface ProjectsTodayKpiResponse {
  success?: boolean;
  message?: string;
  data?: {
    projects_for_design_today?: number;
    projects_for_print_today?: number;
  };
  projects_for_design_today?: number;
  projects_for_print_today?: number;
}

export async function getProjectManagerProjectsTodayKpi(
  categoryId?: number,
  role: UserRole = "project-manager"
): Promise<ProjectsTodayKpiResponse> {
  const params: { category_id?: number } = {};
  if (categoryId) {
    params.category_id = categoryId;
  }
  const response = await api.get<ProjectsTodayKpiResponse>(`/${role}/sales-kpi-cards/projects-today`, { params });
  return response.data;
}

export async function getProjectManagerPaymentStatus(filters: DashboardFilter = {}, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/sales-kpi-cards/payments`, { params: buildRoleParams(filters, role) });
  return response.data;
}

export async function getProjectManagerTasksKpiCards(filters: DashboardFilter = {}, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/tasks-kpi-cards`, { params: buildRoleParams(filters, role) });
  return response.data;
}

export async function getEssentialKpiCards(filters: DashboardFilter = {}, role: UserRole = "project-manager"): Promise<any> {
  const endpoints = [
    `/${role}/essential-kpi-cards/essential-kpi-cards`,
    `/admin/essential-kpi-cards/essential-kpi-cards`,
    `/api/v1/admin/essential-kpi-cards/essential-kpi-cards`,
  ];
  const params = buildRoleParams(filters, role);

  for (let i = 0; i < endpoints.length; i++) {
    try {
      const response = await api.get(endpoints[i], { params });
      return response.data;
    } catch (err: any) {
      if (err.response?.status === 404 && i < endpoints.length - 1) {
        continue;
      }
      if (i === endpoints.length - 1) {
        throw err;
      }
    }
  }
  return null;
}

export async function getProjectManagerStaffWiseTasks(filters: DashboardFilter = {}, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/tasks-kpi-cards/staff-wise`, { params: buildRoleParams(filters, role) });
  return response.data;
}

export async function getProjectManagerDesignTasks(filters: DashboardFilter = {}, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/tasks-kpi-cards/design`, { params: buildRoleParams(filters, role) });
  return response.data;
}

export async function getProjectManagerPrintingTasks(filters: DashboardFilter = {}, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/tasks-kpi-cards/printing`, { params: buildRoleParams(filters, role) });
  return response.data;
}

export async function getProjectManagerProductionTasks(filters: DashboardFilter = {}, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/tasks-kpi-cards/production`, { params: buildRoleParams(filters, role) });
  return response.data;
}

export async function getProjectManagerLogisticsTasks(filters: DashboardFilter = {}, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/tasks-kpi-cards/logistics`, { params: buildRoleParams(filters, role) });
  return response.data;
}

export async function getProjectManagerPrintingSubDepartmentTasks(filters: DashboardFilter = {}, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/tasks-kpi-cards/printing/by-sub-department`, { params: buildRoleParams(filters, role) });
  return response.data;
}

export async function getProjectManagerProductionSubDepartmentTasks(filters: DashboardFilter = {}, role: UserRole = "project-manager"): Promise<any> {
  const response = await api.get(`/${role}/tasks-kpi-cards/production/by-sub-department`, { params: buildRoleParams(filters, role) });
  return response.data;
}

// 23. Update Project Design and Print Dates (PUT: /project-manager/projects/dates)
export async function updateProjectDates(
  projectId: number,
  payload: {
    design_date: string | null;
    printing_date: string | null;
    completion_date: string | null;
    completed_date: string | null;
  }
): Promise<any> {
  const response = await api.put(`/project-manager/projects/${projectId}/dates`, payload);
  return response.data;
}

// 24. Update Order Completion Date (PUT: /project-manager/orders/[orderId]/completion-date)
export async function updateOrderCompletionDate(
  orderId: number,
  completionDate: string | null,
  projectsOrRole?: any[] | UserRole,
  roleArg?: UserRole
): Promise<any> {
  const role: UserRole = typeof projectsOrRole === "string" ? projectsOrRole : roleArg || "project-manager";
  const payload = {
    order_id: Number(orderId),
    completion_date: completionDate || null,
    completed_date: null,
  };

  try {
    const response = await api.put(`/${role}/orders/${orderId}/completion-date`, payload);
    return response.data;
  } catch (err: any) {
    if (err.response?.status === 404 && role !== "project-manager") {
      const fallbackResponse = await api.put(`/project-manager/orders/${orderId}/completion-date`, payload);
      return fallbackResponse.data;
    }
    throw err;
  }
}


