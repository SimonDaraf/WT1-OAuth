/**
 * Used to ecplicity communicate with the gitlab api.
 */
export class GitlabService {
  /**
   * Returns a generic JSDTO containing user information.
   *
   * @param {string} accessToken - The access token.
   * @returns {object} - The JSDTO containing user information.
   */
  async getUserInformation (accessToken) {
    const result = await fetch('https://gitlab.lnu.se/api/v4/user', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    })

    if (!result.ok) {
      const error = new Error('Could not fetch user info')
      error.status = result.status
      throw error
    }

    const jsonObj = await result.json()
    return {
      id: jsonObj.id,
      name: jsonObj.name,
      username: jsonObj.username,
      email: jsonObj.email,
      lastActivity: jsonObj.last_activity_on,
      avatarUrl: jsonObj.avatar_url
    }
  }

  /**
   * Access the users activities.
   *
   * @param {string} accessToken - The access token.
   * @param {number} page - The page to access.
   * @param {number} [perPage=20] - The amount of entries to access per page.
   * @returns {object} - An object containing the result.
   */
  async getUserActivities (accessToken, page, perPage = 20) {
    const response = await fetch(`https://gitlab.lnu.se/api/v4/events?per_page=${perPage}&page=${page}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      return { error: 'Could not access activities.' } // return empty object in that case.
    }

    return { activities: await response.json(), tPages: response.headers.get('X-Total-Pages') }
  }

  /**
   * Get the authenticated users groups, returns a populated object with groups as well as nested projects.
   *
   * @param {string} accessToken - The access token.
   * @param {string} cursor - The pagination cursor.
   * @param {number} [perPage=5] - The amount of groups to access.
   * @param {number} [projectsPerPage=3] - The amount of nested projects per page.
   * @returns {object} - An object containing the result.
   */
  async getGroups (accessToken, cursor, perPage = 5, projectsPerPage = 3) {
    // Faster to query everything at once... But we have to look this monstrosity
    const query = `
      query($perPage: Int!, $cursor: String, $projectsPerPage: Int!, $projectsCursor: String) {
        currentUser {
          groups(first: $perPage, after: $cursor) {
            nodes {
              id
              name,
              fullPath
              webUrl
              avatarUrl
              projects(first: $projectsPerPage, after: $projectsCursor, includeSubgroups: true) {
                nodes {
                  name
                  fullPath
                  webUrl
                  avatarUrl
                  repository {
                    tree {
                      lastCommit {
                        author {
                          username
                        }
                          authorGravatar
                          committedDate
                      }
                    }
                  }
                }
                pageInfo {
                  hasNextPage
                }
              }
            }
            pageInfo {
              hasNextPage
              endCursor
            }
          }
        }
      }
    `

    const response = await fetch('https://gitlab.lnu.se/api/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query,
        variables: {
          perPage,
          cursor,
          projectsPerPage,
          projectsCursor: null // Not implemented...
        }
      })
    })
    const json = await response.json()

    if (json.error || json.errors) {
      return { error: 'Could not access activities.' } // return empty object in that case.
    }

    const nextCursor = json.data.currentUser.groups.pageInfo.hasNextPage ? json.data.currentUser.groups.pageInfo.endCursor : null
    return { groups: this.#formatGroupData(json.data.currentUser.groups), nextCursor }
  }

  /**
   * Formats the json data into an array of groups.
   *
   * @param {object} rawData - The raw data.
   * @returns {object[]} - The formated data.
   */
  #formatGroupData (rawData) {
    const groupArr = []

    for (const group of rawData.nodes) {
      try {
        groupArr.push({
          id: group.id,
          name: group.name,
          fullPath: group.fullPath,
          avatarUrl: group.avatarUrl,
          relatedProjects: this.#formatProjectsData(group.projects)
        })
      } catch (e) {
        console.error(e)
        continue
      }
    }

    return groupArr
  }

  /**
   * Formats the json data into a more "handable" js object.
   *
   * @param {object} rawData - The raw data.
   * @returns {object} - The formated data.
   */
  #formatProjectsData (rawData) {
    const projectArr = []

    for (const project of rawData.nodes) {
      try {
        const lastCommit = {}

        if (project.repository.tree.lastCommit && project.repository.tree.lastCommit != null) {
          lastCommit.date = new Date(project.repository.tree.lastCommit.committedDate).toLocaleString('sv-SE')
          lastCommit.username = project.repository.tree.lastCommit.author ? project.repository.tree.lastCommit.author.username : ''
          lastCommit.gravatar = project.repository.tree.lastCommit.authorGravatar ? project.repository.tree.lastCommit.authorGravatar : ''
        }

        projectArr.push({
          name: project.name,
          fullPath: project.fullPath,
          webUrl: project.webUrl,
          avatarUrl: project.avatarUrl,
          lastCommit
        })
      } catch (e) {
        console.error(e)
        continue
      }
    }

    return { projects: projectArr, hasMorePages: rawData.pageInfo.hasNextPage }
  }
}
