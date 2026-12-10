import { gql } from '@apollo/client';

const AUTH_FIELDS = `accessToken user { id name email role } workspace { id name }`;

export const LOGIN = gql`mutation Login($input: LoginInput!) { login(input: $input) { ${AUTH_FIELDS} } }`;
export const REGISTER = gql`mutation Register($input: RegisterInput!) { register(input: $input) { ${AUTH_FIELDS} } }`;
export const DEMO_LOGIN = gql`mutation DemoLogin { demoLogin { ${AUTH_FIELDS} } }`;

export const ME = gql`
  query Me {
    me { id name email role }
    workspace { id name }
  }
`;

export const DASHBOARD = gql`
  query Dashboard {
    dashboard {
      pipelineValue
      openDeals
      wonThisMonth
      winRate
      totalClients
      openTasks
      overdueTasks
      byStage { stage count value }
      revenueByMonth { month won }
      recentActivity { id message createdAt actor { id name } }
    }
  }
`;

const DEAL_FIELDS = `
  id title value stage position expectedCloseDate closedAt
  client { id name company }
  owner { id name }
`;

export const DEALS = gql`query Deals($clientId: String) { deals(clientId: $clientId) { ${DEAL_FIELDS} } }`;
export const CREATE_DEAL = gql`mutation CreateDeal($input: CreateDealInput!) { createDeal(input: $input) { ${DEAL_FIELDS} } }`;
export const UPDATE_DEAL = gql`mutation UpdateDeal($input: UpdateDealInput!) { updateDeal(input: $input) { ${DEAL_FIELDS} } }`;
export const MOVE_DEAL = gql`mutation MoveDeal($input: MoveDealInput!) { moveDeal(input: $input) { ${DEAL_FIELDS} } }`;
export const DELETE_DEAL = gql`mutation DeleteDeal($id: ID!) { deleteDeal(id: $id) }`;

const CLIENT_FIELDS = `id name company email phone industry notes createdAt`;

export const CLIENTS = gql`
  query Clients($search: String) {
    clients(search: $search) { ${CLIENT_FIELDS} openDeals wonValue }
  }
`;
export const CLIENT = gql`query Client($id: ID!) { client(id: $id) { ${CLIENT_FIELDS} } }`;
export const CREATE_CLIENT = gql`mutation CreateClient($input: CreateClientInput!) { createClient(input: $input) { ${CLIENT_FIELDS} } }`;
export const UPDATE_CLIENT = gql`mutation UpdateClient($input: UpdateClientInput!) { updateClient(input: $input) { ${CLIENT_FIELDS} } }`;
export const DELETE_CLIENT = gql`mutation DeleteClient($id: ID!) { deleteClient(id: $id) }`;

const TASK_FIELDS = `
  id title description status priority dueDate
  assignee { id name }
  client { id name company }
`;

export const TASKS = gql`query Tasks($filter: TaskFilter) { tasks(filter: $filter) { ${TASK_FIELDS} } }`;
export const CREATE_TASK = gql`mutation CreateTask($input: CreateTaskInput!) { createTask(input: $input) { ${TASK_FIELDS} } }`;
export const UPDATE_TASK = gql`mutation UpdateTask($input: UpdateTaskInput!) { updateTask(input: $input) { ${TASK_FIELDS} } }`;
export const DELETE_TASK = gql`mutation DeleteTask($id: ID!) { deleteTask(id: $id) }`;

export const TEAM = gql`query Team { teamMembers { id name email role createdAt } }`;
export const ADD_MEMBER = gql`
  mutation AddMember($input: AddMemberInput!) {
    addTeamMember(input: $input) { temporaryPassword user { id name email role createdAt } }
  }
`;
export const CHANGE_ROLE = gql`
  mutation ChangeRole($input: ChangeRoleInput!) { changeMemberRole(input: $input) { id role } }
`;
export const REMOVE_MEMBER = gql`mutation RemoveMember($userId: ID!) { removeTeamMember(userId: $userId) }`;
